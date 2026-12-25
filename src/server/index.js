import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import analyzeRoutes from './routes/analyze.js';
import projectsRoutes from './routes/projects.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '250kb' }));

// API routes
app.use('/api/analyze', analyzeRoutes);
app.use('/api/projects', projectsRoutes);

// Sample requests
app.get('/api/samples', (req, res) => {
  res.json({
    samples: [
      {
        id: 'ecommerce-clothing',
        projectType: 'E-commerce',
        requestText: 'Build a modern e-commerce website for my clothing business. I need it quickly. Include payment options.',
      },
      {
        id: 'website-portfolio',
        projectType: 'Website Development',
        requestText: 'I need a simple, attractive website for my consulting firm with a homepage, about page, and contact form. Launch ASAP.',
      },
      {
        id: 'mobile-fitness',
        projectType: 'Mobile Application',
        requestText: 'Create a user-friendly fitness tracking mobile app for iOS and Android with workout plans and progress charts.',
      },
    ],
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'BriefReady API is running' });
});

// Error handling - must be last
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`BriefReady server running on port ${PORT}`);
});