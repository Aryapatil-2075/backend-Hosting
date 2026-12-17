import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 4000),
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://localhost:27017/ticket_booking',
  testMongoUri: process.env.MONGODB_TEST_URI ?? 'mongodb://localhost:27017/ticket_booking_test',
  jwtSecret: process.env.JWT_SECRET ?? 'fa2c3d08e02a8890caec1818ab5bda68d3854690512566de9861529791dee9211c4fa201a22f0efaa28dcf720c23dfe2',
};
