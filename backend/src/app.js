import Fastify from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUI from '@fastify/swagger-ui';
import dbPlugin from './plugins/db.js';
import requisitionRoutes from './routes/requisition-routes.js';
import purchaseOrderRoutes from './routes/purchase-order-routes.js';
import goodsReceiptRoutes from './routes/goods-receipt-routes.js';

export function buildApp() {
  const app = Fastify({ logger: true });

  app.register(cors, {
    origin: true,
  });

  app.register(dbPlugin);
  // OpenAPI / Swagger
  app.register(swagger, {
    openapi: {
      info: {
        title: 'Procurement MVP API',
        version: '1.0.0',
        description: 'API documentation for the Procurement MVP workshop',
      },
      servers: [{ url: `http://localhost:${process.env.PORT || 3000}` }],
    },
    exposeRoute: true,
  });

  app.register(swaggerUI, {
    routePrefix: '/api-docs',
    uiConfig: {
      docExpansion: 'list',
    },
    uiHooks: {
      onRequest: (request, reply, next) => next(),
      preHandler: (request, reply, next) => next(),
    },
    staticCSP: true,
    transformStaticCSP: (header) => header,
  });
  app.register(requisitionRoutes);
  app.register(purchaseOrderRoutes);
  app.register(goodsReceiptRoutes);

  app.get('/health', async () => ({ status: 'ok' }));

  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);
    if (reply.sent) {
      return;
    }

    reply.code(500).send({ message: 'Internal server error' });
  });

  return app;
}
