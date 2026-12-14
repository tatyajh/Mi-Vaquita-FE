import apiClient from '../../services/apiClient';
import { getPrivateActivity } from '../../services/CommunityService';

jest.mock('../../services/apiClient', () => ({ get: jest.fn() }));

beforeEach(() => {
  apiClient.get.mockResolvedValue({ data: { id: 6 } });
});

afterEach(() => {
  localStorage.removeItem('token');
  localStorage.removeItem('guestAccessToken');
  jest.clearAllMocks();
});

it('uses the signed-in account for a direct assignment link even if a guest token is stored', async () => {
  localStorage.setItem('token', 'registered-account');
  localStorage.setItem('guestAccessToken', 'old-invitation');

  await getPrivateActivity(6);

  expect(apiClient.get).toHaveBeenCalledWith('/community/activities/6/private', {});
});

it('keeps a PIN-based invitation in guest mode even when an account is signed in', async () => {
  localStorage.setItem('token', 'registered-account');
  localStorage.setItem('guestAccessToken', 'current-invitation');

  await getPrivateActivity(6, 'guest');

  expect(apiClient.get).toHaveBeenCalledWith('/community/activities/6/private', {
    headers: { Authorization: 'Bearer current-invitation' },
    skipAuthRedirect: true,
  });
});

it('does not use a guest token for a link intended for a registered account', async () => {
  localStorage.setItem('guestAccessToken', 'old-invitation');

  await getPrivateActivity(6, 'account');

  expect(apiClient.get).toHaveBeenCalledWith('/community/activities/6/private', {});
});
