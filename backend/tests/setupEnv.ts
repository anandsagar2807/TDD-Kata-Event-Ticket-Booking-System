process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-with-enough-length';
process.env.JWT_EXPIRES_IN = '24h';
process.env.BCRYPT_ROUNDS = '4';
process.env.CORS_ORIGIN = 'http://localhost:5173';
delete process.env.DATABASE_URL;
delete process.env.DIRECT_URL;
