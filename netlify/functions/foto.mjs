import {getStore} from '@netlify/blobs'
import {photo} from '../../lib/fotos.mjs'
export const config={path:'/api/foto/:id'}
export default req=>photo(req,getStore({name:'namuli-v1',consistency:'strong'}))
