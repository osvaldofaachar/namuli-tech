import {getStore} from '@netlify/blobs'
import {api} from '../../lib/api.mjs'
export const config={path:'/api/loja',rateLimit:{action:'rate_limit',windowSize:60,windowLimit:60,aggregateBy:['ip']}}
export default request=>api(request,getStore({name:'namuli-v1',consistency:'strong'}),process.env.ADMIN_PASSWORD)
