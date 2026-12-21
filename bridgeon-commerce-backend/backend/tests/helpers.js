// Must be imported before any src/ module so environment validation sees these values.
process.env.NODE_ENV = "test";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/bridgeon_test";
process.env.JWT_SECRET = "t".repeat(40);
process.env.ADMIN_JWT_SECRET = "a".repeat(40);
process.env.API_KEY_PEPPER = "p".repeat(40);
process.env.BCRYPT_ROUNDS = "10";
