import { boot } from 'quasar/wrappers'
import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
// import axios from 'axios'

window.Pusher = Pusher

const echo = new Echo({
  broadcaster: 'reverb',
  key: 'tdvspbz7irbazbnyhizh',
  wsHost: 'ws.api.wehlo.net',
  wsPort: 80,
  wssPort: 443,
  forceTLS: true,
  disableStats: true,
  enabledTransports: ['ws', 'wss']

  // LOCAL
  // broadcaster: 'reverb',
  // key: 'gn6otnywypzf6hlq9aua',
  // wsHost: 'localhost',
  // wsPort: 8080,
  // wssPort: 443,
  // forceTLS: false,
  // disableStats: true

})

export default boot(({ app }) => {
  app.config.globalProperties.$echo = echo
})

export { echo }
