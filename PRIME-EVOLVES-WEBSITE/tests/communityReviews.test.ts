import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createMarketApp } from '../server/app.js';

describe('PRIME EVOLVES — Section 04 Community Reviews Backend', () => {
  it('validates submissions, keeps new reviews PENDING, enforces admin auth, and updates public stats on approval', async () => {
    const { app, adminService } = createMarketApp({ dbPath: ':memory:' });

    // Provision admin
    adminService.provisionInitialSuperAdmin(
      'reviews-admin@primeevolves.test',
      'StrongPassword#2026'
    );

    // 1. Initial public state is empty
    const initRes = await request(app).get('/api/v1/reviews');
    expect(initRes.status).toBe(200);
    expect(initRes.body.reviews).toEqual([]);
    expect(initRes.body.stats.totalApproved).toBe(0);
    expect(initRes.body.stats.averageRating).toBe(0);

    // 2. Reject invalid submission
    const badRes = await request(app)
      .post('/api/v1/reviews')
      .send({ displayName: 'A', rating: 6, content: 'short' });
    expect(badRes.status).toBe(400);

    // 3. Submit valid review -> stored as PENDING, not public
    const submitRes = await request(app)
      .post('/api/v1/reviews')
      .send({
        displayName: 'Alex Trader',
        rating: 5,
        title: 'Clean interface',
        content: 'The chart tools and layout are super responsive and easy to navigate.',
      });
    expect(submitRes.status).toBe(201);
    expect(submitRes.body.review.status).toBe('PENDING');
    expect(submitRes.body.review.is_verified).toBe(false);

    // Public list must still be empty
    const afterSubmitPublic = await request(app).get('/api/v1/reviews');
    expect(afterSubmitPublic.body.reviews).toHaveLength(0);
    expect(afterSubmitPublic.body.stats.totalApproved).toBe(0);

    // 4. Submit a second review to be rejected later
    const secondRes = await request(app)
      .post('/api/v1/reviews')
      .send({
        displayName: 'Sam Guest',
        rating: 2,
        content: 'Just testing the moderation workflow for rejected reviews.',
      });
    expect(secondRes.status).toBe(201);

    // 5. Unauthenticated admin access is rejected
    const unauthAdmin = await request(app).get('/api/v1/admin/reviews');
    expect(unauthAdmin.status).toBe(401);

    // 6. Admin logs in, lists PENDING, approves first, rejects second
    const loginRes = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'reviews-admin@primeevolves.test', password: 'StrongPassword#2026' });
    expect(loginRes.status).toBe(200);
    const adminToken = loginRes.body.token as string;

    const listPending = await request(app)
      .get('/api/v1/admin/reviews?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listPending.status).toBe(200);
    expect(listPending.body.counts.PENDING).toBe(2);

    const approveRes = await request(app)
      .patch(`/api/v1/admin/reviews/${submitRes.body.review.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.review.status).toBe('APPROVED');

    const rejectRes = await request(app)
      .patch(`/api/v1/admin/reviews/${secondRes.body.review.id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.review.status).toBe('REJECTED');

    // 7. Public endpoint now shows only the 1 approved review and accurate stats
    const publicFinal = await request(app).get('/api/v1/reviews');
    expect(publicFinal.status).toBe(200);
    expect(publicFinal.body.reviews).toHaveLength(1);
    expect(publicFinal.body.reviews[0].display_name).toBe('Alex Trader');
    expect(publicFinal.body.stats.totalApproved).toBe(1);
    expect(publicFinal.body.stats.averageRating).toBe(5);
  });
});
