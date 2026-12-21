const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const Resource = require('../models/Resource.model');
const Booking = require('../models/Booking.model');

// First run of mongodb-memory-server downloads ~509 MB, so give beforeAll extra time
jest.setTimeout(30000);

let mongoServer;

// Always use a future date so tests don't depend on today's date
const FUTURE_DATE = '2099-06-15';

beforeAll(async () => {
  if (process.env.TEST_MONGODB_URI) {
    await mongoose.connect(process.env.TEST_MONGODB_URI);
    return;
  }
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 300000);

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    await Booking.deleteMany({});
    await Resource.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Resources API', () => {
  test('creates, lists, gets, updates, and deletes a resource', async () => {
    const createRes = await request(app)
      .post('/api/resources')
      .send({ name: 'CS Lab 1', type: 'lab', capacity: 40, location: 'Block A' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.name).toBe('CS Lab 1');
    const id = createRes.body._id;

    const listRes = await request(app).get('/api/resources');
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);

    const getRes = await request(app).get(`/api/resources/${id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body._id).toBe(id);

    const updateRes = await request(app)
      .put(`/api/resources/${id}`)
      .send({ capacity: 50 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.capacity).toBe(50);

    const deleteRes = await request(app).delete(`/api/resources/${id}`);
    expect(deleteRes.status).toBe(200);

    const afterDelete = await request(app).get(`/api/resources/${id}`);
    expect(afterDelete.status).toBe(404);
  });

  test('returns 400 for invalid resource data', async () => {
    const res = await request(app)
      .post('/api/resources')
      .send({ name: 'Bad Room', type: 'gym', capacity: 0, location: '' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('blocks deleting a resource with active bookings (409), allows after cancel', async () => {
    const resource = await Resource.create({
      name: 'Main Hall',
      type: 'hall',
      capacity: 200,
      location: 'Block B',
    });

    const bookingRes = await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Orientation',
      bookedBy: 'Admin',
      date: FUTURE_DATE,
      startTime: '09:00',
      endTime: '11:00',
    });
    expect(bookingRes.status).toBe(201);

    const blockedDelete = await request(app).delete(`/api/resources/${resource._id}`);
    expect(blockedDelete.status).toBe(409);
    expect(blockedDelete.body.error).toMatch(/active bookings/i);

    const cancelRes = await request(app).put(
      `/api/bookings/${bookingRes.body._id}/cancel`
    );
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('cancelled');

    const allowedDelete = await request(app).delete(`/api/resources/${resource._id}`);
    expect(allowedDelete.status).toBe(200);
  });
});

describe('Bookings API & clash detection', () => {
  let resource;

  beforeEach(async () => {
    resource = await Resource.create({
      name: 'Seminar Room',
      type: 'room',
      capacity: 30,
      location: 'Block C',
    });
  });

  test('allows non-overlapping and back-to-back bookings, rejects overlapping with 409', async () => {
    const first = await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Morning Standup',
      bookedBy: 'Alice',
      date: FUTURE_DATE,
      startTime: '09:00',
      endTime: '10:00',
    });
    expect(first.status).toBe(201);

    // Back-to-back (10:00-11:00) must succeed
    const backToBack = await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Design Review',
      bookedBy: 'Bob',
      date: FUTURE_DATE,
      startTime: '10:00',
      endTime: '11:00',
    });
    expect(backToBack.status).toBe(201);

    // Overlap (09:30-10:30) must return 409
    const clash = await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Clashing Meeting',
      bookedBy: 'Charlie',
      date: FUTURE_DATE,
      startTime: '09:30',
      endTime: '10:30',
    });
    expect(clash.status).toBe(409);
    expect(clash.body.error).toMatch(/clashes/i);
  });

  test('allows rebooking a cancelled slot and blocks double-cancel', async () => {
    const first = await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Slot A',
      bookedBy: 'Alice',
      date: FUTURE_DATE,
      startTime: '14:00',
      endTime: '15:00',
    });
    expect(first.status).toBe(201);

    const cancel1 = await request(app).put(`/api/bookings/${first.body._id}/cancel`);
    expect(cancel1.status).toBe(200);
    expect(cancel1.body.status).toBe('cancelled');

    const cancel2 = await request(app).put(`/api/bookings/${first.body._id}/cancel`);
    expect(cancel2.status).toBe(400);

    const rebook = await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Slot B',
      bookedBy: 'Bob',
      date: FUTURE_DATE,
      startTime: '14:00',
      endTime: '15:00',
    });
    expect(rebook.status).toBe(201);
  });

  test('filters bookings by resource and date', async () => {
    const other = await Resource.create({
      name: 'Hall 2',
      type: 'hall',
      capacity: 100,
      location: 'Block D',
    });

    await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Day 1',
      bookedBy: 'Alice',
      date: '2099-06-15',
      startTime: '09:00',
      endTime: '10:00',
    });
    await request(app).post('/api/bookings').send({
      resource: other._id,
      title: 'Day 2',
      bookedBy: 'Bob',
      date: '2099-06-16',
      startTime: '11:00',
      endTime: '12:00',
    });

    const byResource = await request(app)
      .get('/api/bookings')
      .query({ resource: String(resource._id) });
    expect(byResource.status).toBe(200);
    expect(byResource.body).toHaveLength(1);
    expect(byResource.body[0].title).toBe('Day 1');
    expect(byResource.body[0].resource.name).toBe('Seminar Room');

    const byDate = await request(app)
      .get('/api/bookings')
      .query({ date: '2099-06-16' });
    expect(byDate.status).toBe(200);
    expect(byDate.body).toHaveLength(1);
    expect(byDate.body[0].title).toBe('Day 2');
  });

  test('rejects invalid time range and past date with 400', async () => {
    const badTime = await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Invalid Time',
      bookedBy: 'Alice',
      date: FUTURE_DATE,
      startTime: '15:00',
      endTime: '14:00',
    });
    expect(badTime.status).toBe(400);

    const pastDate = await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Past Date',
      bookedBy: 'Alice',
      date: '2020-01-01',
      startTime: '09:00',
      endTime: '10:00',
    });
    expect(pastDate.status).toBe(400);
  });

  test('allows updating a booking without clashing with itself', async () => {
    const created = await request(app).post('/api/bookings').send({
      resource: resource._id,
      title: 'Initial',
      bookedBy: 'Alice',
      date: FUTURE_DATE,
      startTime: '09:00',
      endTime: '11:00',
    });
    expect(created.status).toBe(201);

    const updated = await request(app)
      .put(`/api/bookings/${created.body._id}`)
      .send({ title: 'Renamed', startTime: '09:30', endTime: '11:30' });
    expect(updated.status).toBe(200);
    expect(updated.body.title).toBe('Renamed');
  });

  test('handles malformed JSON with 400 and unknown route with 404', async () => {
    const badJson = await request(app)
      .post('/api/resources')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(badJson.status).toBe(400);

    const unknown = await request(app).get('/api/does-not-exist');
    expect(unknown.status).toBe(404);
  });
});
