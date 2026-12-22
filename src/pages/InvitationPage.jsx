import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Paper, Stack, TextField, Typography } from '@mui/material';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MILK_BAG_RADIUS } from '../utils/shape';
import * as api from '../services/CommunityService';

export default function InvitationPage() {
  const [params] = useSearchParams(), navigate = useNavigate(), token = params.get('token') || '';
  const [status, setStatus] = useState(null);
  const [mode, setMode] = useState('new');
  const [pin, setPin] = useState(''), [confirmPin, setConfirmPin] = useState('');
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setStatus(null);
    if (!token) { setStatus({ state: 'unknown' }); return () => { active = false; }; }
    api.getInvitationStatus(token).then(result => {
      if (!active) return;
      setStatus(result);
      setMode(result.state === 'claimed' ? 'returning' : 'new');
    }).catch(() => { if (active) setStatus({ state: 'error' }); });
    return () => { active = false; };
  }, [token]);

  const submit = async () => {
    if (!/^\d{4,8}$/.test(pin)) return setError('El PIN debe tener entre 4 y 8 números.');
    if (mode !== 'returning' && pin !== confirmPin) return setError('Los PIN no coinciden.');
    if (mode === 'reset' && !/^\d{10}$/.test(code)) return setError('Escribe el código privado de 10 números.');
    setBusy(true); setError('');
    try {
      const result = mode === 'reset' ? await api.resetInvitationPin(token, code, pin)
        : mode === 'returning' ? await api.accessInvitation(token, pin) : await api.claimInvitation(token, pin);
      localStorage.setItem('guestAccessToken', result.accessToken);
      const target = result.scope?.type === 'activity'
        ? '/actividades/' + result.scope.id + '/privado?acceso=invitado'
        : '/natilleras/' + result.scope.id + '/privado';
      navigate(target, { replace: true });
    } catch (e) {
      if (e.response?.data?.code === 'INVITATION_ALREADY_CLAIMED') {
        setMode('returning'); setPin(''); setConfirmPin('');
      }
      setError(e.response?.data?.message || 'No pudimos abrir la invitación.');
    } finally { setBusy(false); }
  };
  const changeMode = value => { setMode(value); setError(''); setPin(''); setConfirmPin(''); setCode(''); };
  const reactivate = async () => {
    setBusy(true); setError('');
    try {
      await api.restoreInvitation(status.activityId, token);
      const result = await api.getInvitationStatus(token);
      setStatus(result);
      changeMode(result.state === 'claimed' ? 'returning' : 'new');
    } catch (e) {
      setError(e.response?.data?.message || 'Solo la organización puede reactivar este enlace.');
    } finally { setBusy(false); }
  };
  const unavailable = status && !['new', 'claimed'].includes(status.state);
  const next = params.get('next') || '';
  const admin = /^\/actividades\/\d+\/privado$/.test(next) ? next.replace('/actividades/', '/activities/').replace('/privado', '') : null;
  return <Box sx={{ minHeight: '100vh', background: '#f1f7df', display: 'grid', placeItems: 'center', p: 2 }}>
    <Paper sx={{ width: '100%', maxWidth: 460, p: { xs: 3, sm: 5 }, borderRadius: MILK_BAG_RADIUS }}>
      <Stack spacing={2}>
        <Typography variant="h4" color="accentGreen.dark">Tu invitación</Typography>
        {!status && <CircularProgress />}
        {unavailable ? <>
          <Alert severity="warning">{status.state === 'error' ? 'No pudimos consultar el enlace. Recarga la página.' :
            'Este enlace no está activo. Pide a la organización que reactive los enlaces originales.'}</Alert>
          {admin && <Button component={Link} to={admin}>Administrar actividad</Button>}
          {status.state === 'revoked' && status.activityId && localStorage.getItem('token') &&
            <Button variant="contained" disabled={busy} onClick={reactivate}>Reactivar este enlace como organizador</Button>}
          {status.state === 'revoked' && status.activityId && !localStorage.getItem('token') &&
            <Button component={Link} to={'/login?volver=' + encodeURIComponent('/invitacion?' + params.toString())}>Entrar como organizador</Button>}
          {error && <Alert severity="error">{error}</Alert>}
        </> : status && <>
          <Typography color="text.secondary">{mode === 'reset' ? 'Pide un código privado a la organización para crear un nuevo PIN.' :
            mode === 'returning' ? 'Escribe el PIN que creaste para volver a entrar.' : 'Crea un PIN para consultar tu asignación.'}</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          {mode === 'reset' && <TextField label="Código privado de la organización" value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 10))} inputProps={{ inputMode: 'numeric' }} />}
          <TextField label={mode === 'reset' ? 'Nuevo PIN' : 'PIN'} type="password"
            inputProps={{ inputMode: 'numeric', maxLength: 8 }} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} />
          {mode !== 'returning' && <TextField label="Confirmar PIN" type="password"
            inputProps={{ inputMode: 'numeric', maxLength: 8 }} value={confirmPin} onChange={e => setConfirmPin(e.target.value.replace(/\D/g, ''))} />}
          <Button variant="green" size="large" disabled={busy} onClick={submit}>
            {mode === 'returning' ? 'Entrar' : mode === 'reset' ? 'Guardar nuevo PIN' : 'Aceptar invitación'}
          </Button>
          {mode === 'returning' && status.scopeType === 'activity' &&
            <Button onClick={() => changeMode('reset')}>Olvidé mi PIN</Button>}
          {mode === 'reset' && <Button onClick={() => changeMode('returning')}>Volver a ingresar con PIN</Button>}
          {mode === 'new' && <Button onClick={() => changeMode('returning')}>Ya tengo un PIN</Button>}
        </>}
      </Stack>
    </Paper>
  </Box>;
}
