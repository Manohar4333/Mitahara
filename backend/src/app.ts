
import express, {
  Application,
  Request,
  Response,
  NextFunction,
} from 'express';

import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';

import { ENV } from './config/env.js';
import { connectDB } from './config/db.js';

import { errorHandler } from './middleware/errorMiddleware.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

// ==========================================
// CREATE EXPRESS APPLICATION
// ==========================================

export const createApp = (): Application => {
  const app: Application = express();

  // ==========================================
  // SECURITY HEADERS
  // ==========================================

  app.use(
    helmet({
      crossOriginResourcePolicy: {
        policy: 'cross-origin',
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  // ==========================================
  // CORS CONFIGURATION
  // ==========================================

  const allowedOrigins = [
    ENV.FRONTEND_URL,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://mitahara.online',
    'https://www.mitahara.online',
    'https://mitahara.vercel.app',
    'https://mitahara-yirj.vercel.app',
  ].filter((origin): origin is string => Boolean(origin));

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow server-to-server requests.
        if (!origin) {
          return callback(null, true);
        }

        // Allow configured frontend domains.
        if (
          allowedOrigins.includes(origin) ||
          (ENV.NODE_ENV !== 'production' &&
            origin.endsWith('.localhost:3000'))
        ) {
          return callback(null, true);
        }

        return callback(
          new Error(`Origin not allowed by CORS: ${origin}`)
        );
      },

      credentials: true,

      methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS',
      ],

      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'Cookie',
      ],
    })
  );

  // ==========================================
  // BODY PARSING AND COOKIES
  // ==========================================

  app.use(express.json({ limit: '10mb' }));

  app.use(
    express.urlencoded({
      extended: true,
      limit: '10mb',
    })
  );

  app.use(cookieParser());

  // ==========================================
  // REQUEST LOGGING
  // ==========================================

  if (ENV.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // ==========================================
  // RATE LIMITING
  // ==========================================

  app.use('/api', apiLimiter);

  // ==========================================
  // DATABASE CONNECTION MIDDLEWARE
  // ==========================================

  app.use(
    (
      _req: Request,
      _res: Response,
      next: NextFunction
    ) => {
      connectDB()
        .then(() => next())
        .catch(next);
    }
  );

  // ==========================================
  // HEALTH CHECK
  // ==========================================

  app.get(
    ['/health', '/api/health'],
    (_req: Request, res: Response) => {
      return res.status(200).json({
        success: true,
        status: 'healthy',
        app: 'MITAHARA E-Commerce API',
        timestamp: new Date().toISOString(),
      });
    }
  );

  // ==========================================
  // API VERSION 1 ROUTES
  // ==========================================

  app.use('/api/v1/auth', authRoutes);

  app.use('/api/v1/products', productRoutes);

  app.use('/api/v1/categories', categoryRoutes);

  app.use('/api/v1/cart', cartRoutes);

  app.use('/api/v1/orders', orderRoutes);

  app.use('/api/v1/coupons', couponRoutes);

  app.use('/api/v1/user', userRoutes);

  app.use('/api/v1/admin', adminRoutes);

  // ==========================================
  // ROOT ROUTE
  // ==========================================

  app.get('/', (_req: Request, res: Response) => {
    return res.status(200).json({
      success: true,
      message: 'Welcome to MITAHARA E-Commerce API',
      version: 'v1',
      health: '/health',
      endpoints: '/api/v1',
    });
  });

  // ==========================================
  // 404 HANDLER
  // ==========================================

  app.use((req: Request, res: Response) => {
    return res.status(404).json({
      success: false,
      message: `API endpoint ${req.method} ${req.originalUrl} not found.`,
    });
  });

  // ==========================================
  // CENTRALIZED ERROR HANDLER
  // ==========================================

  app.use(errorHandler);

  return app;
};

// ==========================================
// EXPRESS APPLICATION EXPORT FOR VERCEL
// ==========================================

const app = createApp();

export default app;
