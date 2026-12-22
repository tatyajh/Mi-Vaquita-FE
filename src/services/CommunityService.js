import apiClient from './apiClient';

const root = '/community';
const data = (response) => response.data;

// Estas dos son las únicas que un invitado sin cuenta puede llamar:
// usan el token de invitado (guardado aparte en InvitationPage, nunca
// como 'token') si existe. Si quien mira el link SÍ tiene sesión
// propia (por ejemplo el dueño probando su propia invitación), no hay
// guestAccessToken guardado y el interceptor de apiClient manda el
// 'token' normal — el backend acepta cualquiera de los dos acá.
const guestAuthHeader = () => {
  const guestToken = localStorage.getItem('guestAccessToken');
  return guestToken
    ? { headers: { Authorization: `Bearer ${guestToken}` }, skipAuthRedirect: true }
    : {};
};

export const listActivities = () => apiClient.get(`${root}/activities`).then(data);
export const createGuest = (body) => apiClient.post(`${root}/guests`, body).then(data);
export const createActivity = (body) => apiClient.post(`${root}/activities`, body).then(data);
export const getActivity = (id) => apiClient.get(`${root}/activities/${id}`).then(data);
export const updateActivity = (id, body) => apiClient.put(`${root}/activities/${id}`, body).then(data);
export const getPrivateActivity = (id, access) => {
  const path = `${root}/activities/${id}/private`;
  const useGuest = access === 'guest' ||
    (access !== 'account' && !localStorage.getItem('token'));
  return apiClient.get(path, useGuest ? guestAuthHeader() : {}).then(data);
};
export const accessPrivateActivity = (id, identifier, pin) => apiClient.post(
  `${root}/activities/${id}/private/access`, { identifier, pin }, { skipAuthRedirect: true },
).then(data);
export const linkParticipation = (id, guestAccessToken) => apiClient.post(
  `${root}/activities/${id}/link-participation`, { guestAccessToken },
).then(data);
export const getPrivateNatillera = (id) => apiClient.get(`${root}/natilleras/${id}/private`, guestAuthHeader()).then(data);
export const inviteGuest = (id, participantId) => apiClient.post(`${root}/activities/${id}/invitations`, { participantId }).then(data);
export const restoreInvitation = (id, token) => apiClient.post(
  `${root}/activities/${id}/restore-invitation`, { token },
).then(data);
export const restoreOriginalInvitations = id => apiClient.post(
  `${root}/activities/${id}/restore-original-invitations`,
).then(data);
export const generateAccessCode = (id, participantId) => apiClient.post(
  `${root}/activities/${id}/participants/${participantId}/access-code`,
).then(data);
export const resetInvitationPin = (token, code, pin) => apiClient.post(
  `${root}/invitations/reset-pin`, { token, code, pin }, { skipAuthRedirect: true },
).then(data);
export const getInvitationStatus = token => apiClient.post(
  `${root}/invitations/status`, { token }, { skipAuthRedirect: true },
).then(data);
export const setExclusions = (id, participantId, excludedParticipantIds) => apiClient.put(`${root}/activities/${id}/exclusions`, { participantId, excludedParticipantIds }).then(data);
export const setNumbers = (id, assignments) => apiClient.put(`${root}/activities/${id}/numbers`, { assignments }).then(data);
export const drawActivity = (id) => apiClient.post(`${root}/activities/${id}/draw`).then(data);
export const retryNotifications = (id) => apiClient.post(`${root}/activities/${id}/notifications/retry`).then(data);
export const markNotificationManualSent = (id, notificationId) => apiClient.post(`${root}/activities/${id}/notifications/${notificationId}/manual-sent`).then(data);
export const completeActivity = (id) => apiClient.post(`${root}/activities/${id}/complete`).then(data);
export const addTransaction = (id, body) => apiClient.post(`${root}/activities/${id}/transactions`, body).then(data);
export const addProduct = (id, body) => apiClient.post(`${root}/activities/${id}/products`, body).then(data);
export const addInventoryMovement = (id, productId, body) => apiClient.post(`${root}/activities/${id}/products/${productId}/movements`, body).then(data);
export const reconcileActivity = (id) => apiClient.post(`${root}/activities/${id}/reconcile`).then(data);
export const inviteNatilleraGuest = (id, participantId) => apiClient.post(`${root}/natilleras/${id}/invitations`, { participantId }).then(data);
export const addNatilleraQuota = (id, body) => apiClient.post(`${root}/natilleras/${id}/quotas`, body).then(data);
export const addNatilleraContribution = (id, body) => apiClient.post(`${root}/natilleras/${id}/contributions`, body).then(data);
export const addNatilleraLedger = (id, body) => apiClient.post(`${root}/natilleras/${id}/ledger`, body).then(data);
export const claimInvitation = (token, pin) => apiClient.post(`${root}/invitations/claim`, { token, pin }, { skipAuthRedirect: true }).then(data);
export const accessInvitation = (token, pin) => apiClient.post(`${root}/invitations/access`, { token, pin }, { skipAuthRedirect: true }).then(data);
