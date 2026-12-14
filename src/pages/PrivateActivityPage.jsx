import React,{useEffect,useState} from 'react';
import {Alert,Box,Card,Chip,CircularProgress,Typography,Button} from '@mui/material';
import {Link,useParams,useSearchParams} from 'react-router-dom';
import * as api from '../services/CommunityService';
import {formatCurrency as cop} from '../utils/currency';
import '../styles/FeaturePages.css';
import { MILK_BAG_RADIUS } from '../utils/shape';

export default function PrivateActivityPage(){
  const {activityId}=useParams(),[activity,setActivity]=useState(null),[error,setError]=useState('');
  const [params] = useSearchParams();
  const access = params.get('acceso') === 'invitado' ? 'guest' :
    params.get('acceso') === 'cuenta' ? 'account' : undefined;
  const loginUrl = `/login?volver=${encodeURIComponent(`/actividades/${activityId}/privado`)}`;
  useEffect(() => {
    let active = true;
    setActivity(null);
    setError('');
    api.getPrivateActivity(activityId, access)
      .then(result => { if (active) setActivity(result); })
      .catch(error => {
        if (active) setError(error.response?.data?.message || 'No pudimos abrir tu asignación.');
      });
    return () => { active = false; };
  }, [activityId, access]);
  return <Box className="mv-page"><Box sx={{maxWidth:720,mx:'auto',p:{xs:2,md:5}}}>{error&&<Alert severity="error">{error}{access !== 'guest' && <Box sx={{mt:1}}><Button component={Link} to={loginUrl}>Entrar con mi cuenta</Button></Box>}</Alert>}{!activity&&!error&&<Box sx={{textAlign:'center',p:6}}><CircularProgress color="success"/></Box>}{activity&&<><Box className="mv-page-banner"><Box><Typography component="h1">{activity.name}</Typography><Typography>{activity.type==='secret_santa'?'Tu asignación privada':'Tu actividad privada'}</Typography></Box></Box><Card sx={{p:{xs:3,sm:5},borderRadius:MILK_BAG_RADIUS,textAlign:'center',boxShadow:'none'}}><Chip color="success" label={activity.status==='drawn'?'Sorteo realizado':'Pendiente'}/>{activity.myRecipient?<><Typography sx={{mt:3}} color="text.secondary">Te tocó regalarle a</Typography><Typography variant="h3" color="accentGreen.dark" sx={{my:2}}>{activity.myRecipient.name}</Typography></>:<Typography sx={{my:4}}>Tu asignación aparecerá aquí cuando se realice el sorteo.</Typography>}{activity.budget&&<Typography>Presupuesto orientativo: <b>{cop(activity.budget)}</b></Typography>}<Alert severity="info" sx={{mt:3,textAlign:'left'}}>Esta información es privada. No compartas el enlace ni tu PIN.</Alert></Card></>}</Box></Box>;
}
