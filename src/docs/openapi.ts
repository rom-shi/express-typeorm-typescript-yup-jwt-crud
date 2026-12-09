import config from '../config';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'B-Room Bookstore API',
    version: '1.1.0',
    description:
      'REST API for B-Room Bookstore (Express + TypeORM + PostgreSQL + JWT + SKU Cart). Use /auth/login to obtain an accessToken, then click Authorize and enter the token.',
  },
  servers: [
    {
      url: `${config.publicBaseUrl}/api`,
      description: 'Current API Server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Service health check' },
    { name: 'Auth', description: 'Registration, login, token refresh & logout' },
    { name: 'User', description: 'Current user profile, avatar, password & favorites' },
    { name: 'Books', description: 'Catalog filtering, recommendations, details & ratings' },
    { name: 'Comments', description: 'Book comments CRUD' },
    { name: 'Genres', description: 'Book genres with book counts' },
    { name: 'Cart', description: 'SKU-based shopping cart & guest merge' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Validation error' },
        },
      },
      UserModel: {
        type: 'object',
        properties: {
          userId: { type: 'integer', example: 1 },
          email: { type: 'string', example: 'roman@example.com' },
          name: { type: 'string', example: 'Roman' },
          photo: { type: 'string', nullable: true },
          role: { type: 'string', enum: ['user', 'admin'] },
          cartBooks: { type: 'array', items: { type: 'string', format: 'uuid' } },
          favoriteBooks: { type: 'array', items: { type: 'string', format: 'uuid' } },
          ratedBooks: { type: 'array', items: { type: 'string', format: 'uuid' } },
          userRatings: {
            type: 'object',
            additionalProperties: { type: 'integer', minimum: 1, maximum: 5 },
          },
        },
      },
      BookVariantModel: {
        type: 'object',
        properties: {
          variantId: { type: 'string', format: 'uuid' },
          bookId: { type: 'string', format: 'uuid' },
          sku: { type: 'string', example: 'BR-59B4F474-HARD' },
          coverType: { type: 'string', enum: ['hard', 'paper'] },
          price: { type: 'number', example: 0.1849 },
          available: { type: 'boolean', example: true },
          stockCount: { type: 'integer', example: 25 },
        },
      },
      BookModel: {
        type: 'object',
        properties: {
          bookId: { type: 'string', format: 'uuid' },
          title: { type: 'string', example: 'Catch-22' },
          author: { type: 'string', example: 'Joseph Heller' },
          description: { type: 'string' },
          photo: { type: 'string' },
          rating: { type: 'number', example: 4.5 },
          ratingCount: { type: 'integer', example: 12 },
          available: { type: 'boolean' },
          hardcover: { type: 'boolean' },
          paperback: { type: 'boolean' },
          hardPrice: { type: 'number', example: 0.1849 },
          paperPrice: { type: 'number', example: 0.0937 },
          news: { type: 'boolean' },
          bestsaller: { type: 'boolean' },
          date: { type: 'string', example: '10-11-1961' },
          genre: { type: 'array', items: { type: 'string', format: 'uuid' } },
          variants: {
            type: 'array',
            items: { $ref: '#/components/schemas/BookVariantModel' },
          },
        },
      },
      CommentModel: {
        type: 'object',
        properties: {
          commentId: { type: 'string', format: 'uuid' },
          bookId: { type: 'string', format: 'uuid' },
          userId: { type: 'integer', nullable: true },
          edited: { type: 'boolean', example: false },
          author: { type: 'string', example: 'Roman' },
          photo: { type: 'string', nullable: true },
          text: { type: 'string', example: 'Great book!' },
          timer: { type: 'string', example: '25-11-2026, 10:15 pm' },
        },
      },
      GenreModel: {
        type: 'object',
        properties: {
          genreId: { type: 'string', format: 'uuid' },
          genre: { type: 'string', example: 'Sci-Fi' },
          countBooks: { type: 'integer', example: 8 },
        },
      },
      CartItemDto: {
        type: 'object',
        properties: {
          cartId: { type: 'string', format: 'uuid' },
          hardVariantId: { type: 'string', format: 'uuid' },
          paperVariantId: { type: 'string', format: 'uuid' },
          hardCoverCount: { type: 'integer', example: 1 },
          paperCoverCount: { type: 'integer', example: 2 },
        },
      },
      CartResponse: {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/CartItemDto' },
          },
          variantIds: {
            type: 'array',
            items: { type: 'string', format: 'uuid' },
          },
          books: {
            type: 'array',
            items: { $ref: '#/components/schemas/BookModel' },
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: {
          200: { description: 'Service is healthy' },
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Roman' },
                  email: { type: 'string', example: 'user@example.com' },
                  password: { type: 'string', example: 'StrongPass1!' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Registered user + accessToken (+ httpOnly refreshToken cookie)' },
          409: { description: 'Email already registered' },
          429: { description: 'Rate limit exceeded' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate user with email & password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'user@example.com' },
                  password: { type: 'string', example: 'StrongPass1!' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Authenticated user + accessToken' },
          401: { description: 'Invalid credentials' },
          429: { description: 'Rate limit exceeded' },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Issue new accessToken using httpOnly refreshToken cookie',
        responses: {
          200: { description: 'New accessToken issued' },
          401: { description: 'Missing or invalid refresh token' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke refresh session and clear cookie',
        responses: {
          200: { description: 'Logged out' },
        },
      },
    },
    '/user': {
      get: {
        tags: ['User'],
        summary: 'Get current authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'User profile',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/UserModel' } },
            },
          },
        },
      },
      delete: {
        tags: ['User'],
        summary: 'Delete own account (or admin delete target user)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Account deleted' } },
      },
    },
    '/user/edit': {
      put: {
        tags: ['User'],
        summary: 'Update user name, email, or password',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string' },
                  password: { type: 'string' },
                  newPassword: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated user profile' } },
      },
    },
    '/user/uploadphoto': {
      put: {
        tags: ['User'],
        summary: 'Upload base64 data-URL avatar',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: { file: { type: 'string', description: 'Base64 image data URL' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated user with new photo URL' } },
      },
    },
    '/user/photo': {
      delete: {
        tags: ['User'],
        summary: 'Remove current user avatar',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Updated user without photo' } },
      },
    },
    '/user/favorites': {
      get: {
        tags: ['User'],
        summary: 'Get favorite books of the authenticated user',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Ordered array of user favorite BookModel items' },
          401: { description: 'Authentication required' },
        },
      },
      post: {
        tags: ['User'],
        summary: 'Toggle favorite status for a book',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['bookId'],
                properties: { bookId: { type: 'string', format: 'uuid' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated user favorites' } },
      },
    },
    '/books': {
      get: {
        tags: ['Books'],
        summary: 'Query catalog books with filters, sorting, search & pagination',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 0 }, description: '0-based page index' },
          { name: 'pageSize', in: 'query', schema: { type: 'integer', default: 4 } },
          { name: 'genres', in: 'query', schema: { type: 'string' }, description: 'Comma-separated genre UUIDs' },
          { name: 'minPrice', in: 'query', schema: { type: 'number' }, description: 'Min price in USD' },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' }, description: 'Max price in USD' },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['rating', 'price', 'title', 'author', 'date'] } },
          { name: 'order', in: 'query', schema: { type: 'string', enum: ['ASC', 'DESC'] } },
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search by title or author' },
        ],
        responses: {
          200: { description: 'Paginated catalog response with global price bounds' },
        },
      },
    },
    '/books/recommendations': {
      get: {
        tags: ['Books'],
        summary: 'Get smart book recommendations ranked by shared genres, availability, and rating',
        parameters: [
          { name: 'excludeId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 4 } },
        ],
        responses: { 200: { description: 'Ranked array of recommended BookModel items' } },
      },
    },
    '/books/upload': {
      post: {
        tags: ['Books'],
        summary: 'Create a new book with SKU variants (admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'author'],
                properties: {
                  title: { type: 'string', example: 'Dune' },
                  author: { type: 'string', example: 'Frank Herbert' },
                  description: { type: 'string' },
                  photo: { type: 'string', description: 'Image URL or base64 data:image/... URL' },
                  hardcover: { type: 'boolean', example: true },
                  paperback: { type: 'boolean', example: true },
                  hardPrice: { type: 'number', example: 0.1999 },
                  paperPrice: { type: 'number', example: 0.1299 },
                  hardStockCount: { type: 'integer', example: 25 },
                  paperStockCount: { type: 'integer', example: 35 },
                  news: { type: 'boolean', example: true },
                  bestsaller: { type: 'boolean', example: false },
                  date: { type: 'string', example: '2026-11-26' },
                  genre: { type: 'array', items: { type: 'string', format: 'uuid' } },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Created BookModel' },
          403: { description: 'Admin role required' },
          409: { description: 'Book title already exists' },
        },
      },
    },
    '/books/{id}': {
      get: {
        tags: ['Books'],
        summary: 'Get single book details with SKU variants',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          200: {
            description: 'Book details',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BookModel' } } },
          },
          404: { description: 'Book not found' },
        },
      },
      delete: {
        tags: ['Books'],
        summary: 'Permanently delete a book, its SKU variants, and uploaded cover image (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          200: { description: 'Book deleted successfully' },
          403: { description: 'Admin role required' },
          404: { description: 'Book not found' },
        },
      },
    },
    '/books/{id}/rate': {
      post: {
        tags: ['Books'],
        summary: 'Rate a book or update existing rating (1..5 stars)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['rate'],
                properties: { rate: { type: 'integer', minimum: 1, maximum: 5 } },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated BookModel and UserModel' } },
      },
      delete: {
        tags: ['Books'],
        summary: 'Remove own rating from a book',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { 200: { description: 'Updated BookModel and UserModel' } },
      },
    },
    '/books/{id}/comments': {
      get: {
        tags: ['Comments'],
        summary: 'List comments for a book',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { 200: { description: 'Array of CommentModel' } },
      },
      post: {
        tags: ['Comments'],
        summary: 'Post a new comment on a book',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['text'],
                properties: { text: { type: 'string', example: 'Loved this edition!' } },
              },
            },
          },
        },
        responses: { 201: { description: 'Created CommentModel' } },
      },
    },
    '/books/{id}/comments/{commentId}': {
      patch: {
        tags: ['Comments'],
        summary: 'Edit own comment (or admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'commentId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['text'],
                properties: { text: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated CommentModel' },
          403: { description: 'Not the comment author' },
        },
      },
      delete: {
        tags: ['Comments'],
        summary: 'Delete own comment (or admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'commentId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          200: { description: 'Comment deleted' },
          403: { description: 'Not the comment author' },
        },
      },
    },
    '/genres': {
      get: {
        tags: ['Genres'],
        summary: 'List genres with book counts',
        responses: { 200: { description: 'Array of GenreModel' } },
      },
    },
    '/cart': {
      get: {
        tags: ['Cart'],
        summary: 'Get authenticated user SKU cart with full book models',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Current cart state with BookModel list',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CartResponse' } } },
          },
        },
      },
      delete: {
        tags: ['Cart'],
        summary: 'Clear entire cart',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Empty cart' } },
      },
    },
    '/cart/guest': {
      post: {
        tags: ['Cart'],
        summary: 'Resolve book models and SKU variants for an unauthenticated guest cart',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  items: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/CartItemDto' },
                  },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Resolved CartResponse for guest cart' } },
      },
    },
    '/cart/item': {
      put: {
        tags: ['Cart'],
        summary: 'Add or update SKU variant quantity in cart',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  variantId: { type: 'string', format: 'uuid' },
                  bookId: { type: 'string', format: 'uuid' },
                  coverType: { type: 'string', enum: ['hard', 'paper'] },
                  quantity: { type: 'integer', minimum: 0 },
                  delta: { type: 'integer' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated CartResponse' } },
      },
    },
    '/cart/item/{variantId}': {
      delete: {
        tags: ['Cart'],
        summary: 'Remove a single SKU cover variant from cart',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'variantId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { 200: { description: 'Updated CartResponse' } },
      },
    },
    '/cart/merge': {
      post: {
        tags: ['Cart'],
        summary: 'Merge guest localStorage cart into user DB cart',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  items: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/CartItemDto' },
                  },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Merged CartResponse' } },
      },
    },
  },
};
