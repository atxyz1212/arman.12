import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_RESTAURANT_DATA, type RestaurantData } from './src/data/defaultRestaurantData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve('/tmp/arman-chicken-point');
const DATA_FILE = path.join(DATA_DIR, 'restaurant-data.json');

function ensureDataFile(): RestaurantData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_RESTAURANT_DATA, null, 2), 'utf8');
      return structuredClone(DEFAULT_RESTAURANT_DATA);
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as RestaurantData;
    return {
      ...DEFAULT_RESTAURANT_DATA,
      ...parsed,
      settings: {
        ...DEFAULT_RESTAURANT_DATA.settings,
        ...(parsed.settings || {}),
      },
    };
  } catch (err) {
    console.error('Failed to initialize data file, using defaults:', err);
    return structuredClone(DEFAULT_RESTAURANT_DATA);
  }
}

function saveDataFile(data: RestaurantData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist restaurant data:', err);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  let restaurantData: RestaurantData = ensureDataFile();

  // Public restaurant data endpoint (omits adminPin for public visitors)
  app.get('/api/restaurant', (_req, res) => {
    const { adminPin: _pin, ...publicSettings } = restaurantData.settings;
    res.json({
      settings: publicSettings,
      categories: restaurantData.categories,
      menu: restaurantData.menu,
      gallery: restaurantData.gallery,
    });
  });

  // Admin verify PIN
  app.post('/api/admin/verify', (req, res) => {
    const { pin } = req.body as { pin?: string };
    if (!pin || pin !== restaurantData.settings.adminPin) {
      res.status(401).json({ ok: false, error: 'Incorrect Admin PIN' });
      return;
    }
    res.json({ ok: true, data: restaurantData });
  });

  // Admin full update (requires x-admin-pin header matching current PIN)
  app.put('/api/admin/data', (req, res) => {
    const pin = req.header('x-admin-pin');
    if (!pin || pin !== restaurantData.settings.adminPin) {
      res.status(401).json({ ok: false, error: 'Unauthorized admin request' });
      return;
    }
    const incoming = req.body as Partial<RestaurantData>;
    restaurantData = {
      settings: {
        ...restaurantData.settings,
        ...(incoming.settings || {}),
      },
      categories: Array.isArray(incoming.categories) ? incoming.categories : restaurantData.categories,
      menu: Array.isArray(incoming.menu) ? incoming.menu : restaurantData.menu,
      gallery: Array.isArray(incoming.gallery) ? incoming.gallery : restaurantData.gallery,
      inquiries: Array.isArray(incoming.inquiries) ? incoming.inquiries : restaurantData.inquiries,
    };
    saveDataFile(restaurantData);
    res.json({ ok: true, data: restaurantData });
  });

  // Admin reset to defaults
  app.post('/api/admin/reset', (req, res) => {
    const pin = req.header('x-admin-pin');
    if (!pin || pin !== restaurantData.settings.adminPin) {
      res.status(401).json({ ok: false, error: 'Unauthorized admin request' });
      return;
    }
    restaurantData = structuredClone(DEFAULT_RESTAURANT_DATA);
    saveDataFile(restaurantData);
    res.json({ ok: true, data: restaurantData });
  });

  // Public customer inquiry / issue submission
  app.post('/api/inquiries', (req, res) => {
    const { name, phone, message } = req.body as {
      name?: string;
      phone?: string;
      message?: string;
    };
    if (!name?.trim() || !message?.trim()) {
      res.status(400).json({ ok: false, error: 'Name and message are required.' });
      return;
    }
    const newInquiry = {
      id: `inq-${Date.now()}`,
      name: name.trim().slice(0, 80),
      phone: (phone || '').trim().slice(0, 24),
      message: message.trim().slice(0, 500),
      createdAt: new Date().toISOString(),
      status: 'New' as const,
    };
    restaurantData.inquiries = [newInquiry, ...restaurantData.inquiries].slice(0, 100);
    saveDataFile(restaurantData);
    res.json({ ok: true, inquiry: newInquiry });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Arman Chicken Point server running on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
