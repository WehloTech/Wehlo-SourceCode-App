<template>
  <!-- PRELOADER: full-screen loading state shown while data/map are initializing -->
  <div class="fixed-center text-center" v-if="preload">
    <!-- Loading spinner (hourglass style) -->
    <q-spinner-hourglass
      color="secondary"
      size="3em"
    />
    <!-- Loading text -->
    <div class="q-pt-sm">Please wait...</div>
  </div>

  <!-- MAIN LAYOUT: rendered only after preload is finished -->
  <q-layout view="lHh Lpr lFf" v-else>

    <!-- LEFT DRAWER: fixed vertical icon menu (always visible due to breakpoint=0 + show-if-above) -->
    <q-drawer
      v-model="leftDrawerOpen"
      show-if-above
      class="bg-grey-2"
      :width="$q.screen.gt.sm ? 125 : 75"
      :breakpoint="0"
    >
      <!-- Drawer wrapper: flex column so menu area scrolls and footer stays pinned at the bottom -->
      <div class="drawer-container">

        <!-- SCROLLABLE MENU AREA: contains logo + main menu items -->
        <q-scroll-area class="drawer-content">
          <div>

            <!-- LOGO BUTTON: branding / home placeholder (currently no route/handler) -->
            <div class="text-center q-py-md">
              <q-btn flat color="white">
                <q-avatar :size="$q.screen.gt.sm ? '75px' : '40px'" square>
                  <img src="/logo.png" :width="$q.screen.gt.sm ? '75px' : '40px'" />
                </q-avatar>
              </q-btn>
            </div>

            <!-- VERTICAL MENU: each icon opens a dialog panel (not routing) -->
            <q-tabs vertical>

              <!-- DEVICES/SEARCH: opens device list + search dialog -->
              <q-route-tab @click="search.dialog = true">
                <div class="q-py-sm">
                  <q-avatar class="text-primary" rounded>
                    <q-icon name="search" size="35px" />
                  </q-avatar>
                  <div class="text-caption text-weight-medium lh-1 q-pt-xs" v-if="$q.screen.gt.sm">Devices</div>
                </div>
              </q-route-tab>

              <!-- SENSORS: opens sensors selector dialog (changes marker icons/labels) -->
              <q-route-tab @click="sensors.dialog = true">
                <div class="q-py-sm">
                  <q-avatar rounded>
                    <img src="/sensors-icon.png" class="avatar-img" />
                  </q-avatar>
                  <div class="text-caption text-weight-medium lh-1 q-pt-xs" v-if="$q.screen.gt.sm">Sensors</div>
                </div>
              </q-route-tab>

              <!-- MAP SETTINGS: opens map style + layer toggles dialog -->
              <q-route-tab @click="map.dialog = true">
                <div class="q-py-sm">
                  <q-avatar rounded>
                    <img src="/map-icon.png" class="avatar-img" />
                  </q-avatar>
                  <div class="text-caption text-weight-medium lh-1 q-pt-xs" v-if="$q.screen.gt.sm">Map</div>
                </div>
              </q-route-tab>

              <!-- EVACUATION CENTERS: opens centers panel (embedded component) -->
              <q-route-tab @click="ecenters.dialog = true">
                <div class="q-py-sm">
                  <q-avatar rounded>
                    <img src="/search-icon.png" class="avatar-img" />
                  </q-avatar>
                  <div class="text-caption text-weight-medium lh-1 q-pt-xs" v-if="$q.screen.gt.sm">Centers</div>
                </div>
              </q-route-tab>

            </q-tabs>
          </div>
        </q-scroll-area>

        <!-- FOOTER ACTIONS: pinned bottom buttons (notifications, profile, logout placeholder) -->
        <div class="drawer-footer">

          <!-- Notifications dialog trigger -->
          <q-btn
            @click="notification.dialog = true"
            icon="notifications_active"
            text-color="blue-8"
            flat
            class="full-width q-my-xs"
            size="md"
          />

          <!-- Profile dialog trigger -->
          <q-btn
            @click="profile.dialog = true"
            icon="manage_accounts"
            text-color="blue-8"
            flat
            class="full-width q-my-xs"
            size="md"
          />

          <!-- Logout: UI only (no handler attached yet) -->
          <q-btn
            icon="logout"
            text-color="blue-8"
            flat
            class="full-width q-my-xs"
            size="md"
            @click="onLogout()"
          />
        </div>

      </div>
    </q-drawer>

    <!-- SEARCH DIALOG: shows devices list and allows recentering map to a selected device -->
    <q-dialog
      v-model="search.dialog"
      full-height
      transition-show="slide-right"
      transition-hide="slide-left"
      persistent
      class="offset-left-dialog"
    >
      <q-card class="column full-height" style="width: 400px">
        <!-- Sticky header for dialog title + close button -->
        <q-bar class="bg-secondary text-white">
          <div class="text-h6">Search Device</div>
          <q-space />
          <q-btn dense flat icon="close" v-close-popup>
            <q-tooltip anchor="bottom middle" self="center middle" class="bg-dark text-white">Close</q-tooltip>
          </q-btn>
        </q-bar>

        <q-separator />

        <!-- Scrollable dialog content -->
        <q-card-section class="col scroll">

          <!-- Search input: filters devices by multiple fields (computed filteredDevices) -->
          <q-input
            borderless
            dense
            debounce="300"
            v-model="search.filter"
            placeholder="Search"
            filled
            class="q-mb-md"
            clearable
            color="secondary"
            autofocus
          >
            <template v-slot:append>
              <q-icon name="search" />
            </template>
          </q-input>

          <!-- Device result list: clicking one recenters map to device location -->
          <template v-for="(row, i) in filteredDevices" :key="i">
            <q-item
              tag="label"
              v-ripple
              dense
              class="q-py-sm text-weight-medium"
              @click="setCenter(row.lng, row.lat)"
            >
              <!-- Icon on the left -->
              <q-item-section side>
                <q-icon name="my_location" />
              </q-item-section>

              <!-- Device info -->
              <q-item-section>
                <q-item-label>{{ row.name }}</q-item-label>
                <q-item-label caption>Lat:{{ row.lat }} / Lng:{{ row.lng }}</q-item-label>
                <q-item-label caption>{{ row.region }}, {{ row.province }}, {{ row.city }}, {{ row.barangay }}</q-item-label>
              </q-item-section>
            </q-item>
          </template>

        </q-card-section>
      </q-card>
    </q-dialog>

    <!-- EVACUATION CENTERS DIALOG: shows Centers component -->
    <q-dialog
      v-model="ecenters.dialog"
      full-height
      transition-show="slide-right"
      transition-hide="slide-left"
      persistent
      class="offset-left-dialog"
    >
      <q-card class="column full-height" style="width: 400px">
        <!-- Header -->
        <q-bar class="bg-secondary text-white">
          <div class="text-h6">EVACUATION CENTERS</div>
          <q-space />
          <q-btn dense flat icon="close" v-close-popup>
            <q-tooltip anchor="bottom middle" self="center middle" class="bg-dark text-white">Close</q-tooltip>
          </q-btn>
        </q-bar>

        <q-separator />

        <!-- Content -->
        <q-card-section class="col q-pa-none scroll">
          <Centers/>
        </q-card-section>
      </q-card>
    </q-dialog>

    <!-- NOTIFICATIONS DIALOG: shows Alerts component -->
    <q-dialog
      v-model="notification.dialog"
      full-height
      transition-show="slide-right"
      transition-hide="slide-left"
      persistent
      class="offset-left-dialog"
    >
      <q-card class="column full-height" style="width: 400px">
        <!-- Header -->
        <q-bar class="bg-secondary text-white">
          <div class="text-h6">Notifications</div>
          <q-space />
          <q-btn dense flat icon="close" v-close-popup>
            <q-tooltip anchor="bottom middle" self="center middle" class="bg-dark text-white">Close</q-tooltip>
          </q-btn>
        </q-bar>

        <q-separator />

        <!-- Content -->
        <q-card-section class="col q-pa-none scroll">
          <Alerts/>
        </q-card-section>
      </q-card>
    </q-dialog>

    <!-- PROFILE DIALOG: shows Profile component -->
    <q-dialog
      v-model="profile.dialog"
      transition-show="slide-right"
      transition-hide="slide-left"
      persistent
    >
      <q-card class="column" style="width: 500px;">
        <!-- Header -->
        <q-bar class="bg-secondary text-white">
          <div class="text-h6">Profile</div>
          <q-space />
          <q-btn dense flat icon="close" v-close-popup>
            <q-tooltip anchor="bottom middle" self="center middle" class="bg-dark text-white">Close</q-tooltip>
          </q-btn>
        </q-bar>

        <q-separator />

        <!-- Content -->
        <q-card-section class="col q-pa-none scroll">
          <Profile/>
        </q-card-section>
      </q-card>
    </q-dialog>

    <!-- MAP SETTINGS DIALOG: map style selection + overlay toggles -->
    <q-dialog
      v-model="map.dialog"
      full-height
      transition-show="slide-right"
      transition-hide="slide-left"
      persistent
      class="offset-left-dialog"
    >
      <q-card class="column full-height" style="width: 400px">
        <!-- Header -->
        <q-bar class="bg-secondary text-white">
          <div class="text-h6">Map</div>
          <q-space />
          <q-btn dense flat icon="close" v-close-popup>
            <q-tooltip anchor="bottom middle" self="center middle" class="bg-dark text-white">Close</q-tooltip>
          </q-btn>
        </q-bar>

        <q-separator />

        <q-card-section class="col scroll">
          <!-- Map style options: updates map.style and triggers changeStyle() -->
          <template v-for="opt in map.options" :key="opt.label">
            <q-item
              tag="label"
              v-ripple
              dense
              class="q-py-sm text-weight-medium"
              :class="map.style === opt.value ? 'bg-grey-4' : ''"
              @click="map.style = opt.value; changeStyle()"
            >
              <!-- radio select -->
              <q-item-section side>
                <q-radio v-model="map.style" :val="opt.value" color="secondary" />
              </q-item-section>
              <!-- thumbnail -->
              <q-item-section side>
                <img :src="'/mapstyle/' + opt.image" width="30px" />
              </q-item-section>
              <!-- label -->
              <q-item-section>
                <q-item-label>{{ opt.label }}</q-item-label>
              </q-item-section>
            </q-item>
          </template>

          <!-- Toggle hillshade (Mapbox hillshade layer visibility) -->
          <q-item tag="label" v-ripple class="q-py-sm text-weight-medium" @click="toggleHillshade">
            <q-item-section avatar>
              <q-icon name="check_box" v-if="hillshadeVisible" />
              <q-icon name="check_box_outline_blank" v-else />
            </q-item-section>
            <q-item-section>
              <q-item-label>Hillshade</q-item-label>
            </q-item-section>
          </q-item>

          <!-- Toggle 3D buildings extrusion layer visibility -->
          <q-item tag="label" v-ripple class="q-py-sm text-weight-medium" @click="toggleBuildings">
            <q-item-section avatar>
              <q-icon name="check_box" v-if="buildingsVisible" />
              <q-icon name="check_box_outline_blank" v-else />
            </q-item-section>
            <q-item-section>
              <q-item-label>Buildings</q-item-label>
            </q-item-section>
          </q-item>

          <!-- Toggle map pitch to create 3D camera effect -->
          <q-item tag="label" v-ripple class="q-py-sm text-weight-medium" @click="togglePitch">
            <q-item-section avatar>
              <q-icon name="check_box" v-if="is3D" />
              <q-icon name="check_box_outline_blank" v-else />
            </q-item-section>
            <q-item-section>
              <q-item-label>3D View</q-item-label>
            </q-item-section>
          </q-item>

          <!-- Toggle floodzones overlay (fill + outline visibility) -->
          <q-item tag="label" v-ripple class="q-py-sm text-weight-medium" @click="toggleFloodzones">
            <q-item-section avatar>
              <q-icon name="check_box" v-if="flood.visible" />
              <q-icon name="check_box_outline_blank" v-else />
            </q-item-section>
            <q-item-section>
              <q-item-label>Flood Zones</q-item-label>
            </q-item-section>
          </q-item>
        </q-card-section>
      </q-card>
    </q-dialog>

    <!-- SENSORS DIALOG: selects which sensor to display on markers (icon + value label) -->
    <q-dialog
      v-model="sensors.dialog"
      full-height
      transition-show="slide-right"
      transition-hide="slide-left"
      persistent
      class="offset-left-dialog"
    >
      <q-card class="column full-height" style="width: 400px">
        <!-- Header -->
        <q-bar class="bg-secondary text-white">
          <div class="text-h6">Sensors</div>
          <q-space />
          <q-btn dense flat icon="close" v-close-popup>
            <q-tooltip anchor="bottom middle" self="center middle" class="bg-dark text-white">Close</q-tooltip>
          </q-btn>
        </q-bar>

        <q-separator />

        <q-card-section class="col scroll">
          <!-- Render sensor options: selecting triggers updateSensor() to rebuild markers -->
          <template v-for="(opt, i) in sensors.options" :key="i">
            <q-item
              tag="label"
              v-ripple
              class="text-weight-medium"
              :class="sensors.selected === opt ? 'bg-grey-4' : ''"
            >
              <q-item-section side>
                <q-radio
                  v-model="sensors.selected"
                  :val="opt"
                  color="secondary"
                  @update:model-value="updateSensor(opt)"
                />
              </q-item-section>

              <q-item-section avatar>
                <q-img :src="'/parameters/' + opt + '.png'" width="30px" />
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ reformatLabel(opt) }}</q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </q-card-section>
      </q-card>
    </q-dialog>

    <!-- MAP AREA: Mapbox renders into this DOM node via ref="mapContainer" -->
    <q-page-container>
      <div id="map" ref="mapContainer" style="height: 100vh; width: 100%;"></div>
    </q-page-container>

    <!-- DEVICE DETAILS DIALOG: opens when marker clicked (shows MapPopup dashboard) -->
    <q-dialog v-model="dialog.open" persistent transition-show="slide-right" transition-hide="slide-left" full-height full-width>
      <q-card>
        <!-- Header -->
        <q-bar class="bg-blue-6 text-white">
          <div class="text-h6">Device Dashboard</div>
          <q-space />
          <q-btn dense flat icon="close" v-close-popup>
            <q-tooltip anchor="bottom middle" self="center middle" class="bg-dark text-white">Close</q-tooltip>
          </q-btn>
        </q-bar>

        <q-separator />

        <q-card-section class="q-pa-none">
          <!-- Device popup/dashboard component; receives selected sensor + device data -->
          <MapPopup
            v-if="dialog.payload"
            :name="dialog.payload.name"
            :uuid="dialog.payload.uuid"
            :sensor="sensors.selected"
            :device="dialog.payload"
            :data="dialog.payload"
          />
        </q-card-section>
      </q-card>
    </q-dialog>

  </q-layout>
</template>

<script>
/**
 * DashboardLayout
 * Purpose:
 * - Loads devices from API
 * - Initializes Mapbox map centered on user GPS (Capacitor)
 * - Renders device markers and a device details dialog on marker click
 * - Provides left drawer dialogs for: Search, Sensors, Map settings, Evacuation Centers, Notifications, Profile
 * - Adds optional overlays: hillshade, 3D buildings, pitch "3D view", floodzones GeoJSON overlay
 */
import { defineComponent, ref, watch } from 'vue'
import { date } from 'quasar'

/** Embedded panels */
import Alerts from 'components/Alerts.vue'
import Profile from 'components/Profile.vue'
import Centers from 'components/Centers.vue'
import MapPopup from 'components/MarkerPopup.vue'

/** Map engine */
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

/** GPS location provider (works best in Capacitor mobile builds) */
import { Geolocation } from '@capacitor/geolocation'

export default defineComponent({
  name: 'DashboardLayout',

  /** Registers embedded components used in dialogs */
  components: {
    MapPopup,
    Alerts,
    Centers,
    Profile
  },

  /**
   * Composition API
   * Use:
   * - Controls QDrawer open/close state
   * - Provides toggleLeftDrawer() helper
   */
  setup () {
    const leftDrawerOpen = ref(false)

    return {
      leftDrawerOpen,
      toggleLeftDrawer () {
        leftDrawerOpen.value = !leftDrawerOpen.value
      }
    }
  },

  /**
   * Options API state
   * Use:
   * - Stores UI dialog flags
   * - Stores device list and derived lists
   * - Stores Mapbox map instance and layer toggles
   * - Stores floodzones config used by add/toggle/remove functions
   */
  data () {
    return {
      /** When true, show preloader spinner */
      preload: true,

      /** Main device list from API (each has lat/lng/name/latest_record/geo_json/etc.) */
      rows: [],

      /** Search dialog state */
      search: {
        dialog: false,
        filter: null,
        rows: []
      },

      /** Dialog visibility flags */
      ecenters: { dialog: false },
      notification: { dialog: false },
      profile: { dialog: false },

      /** Map style dialog state + available Mapbox styles */
      map: {
        style: 'mapbox://styles/mapbox/streets-v12',
        dialog: false,
        options: [
          { label: 'Streets', image: 'streets.png', value: 'mapbox://styles/mapbox/streets-v12', color: 'primary' },
          { label: 'Outdoors', image: 'outdoors.png', value: 'mapbox://styles/mapbox/outdoors-v12', color: 'primary' },
          { label: 'Light', image: 'light.png', value: 'mapbox://styles/mapbox/light-v11', color: 'primary' },
          { label: 'Dark', image: 'dark.png', value: 'mapbox://styles/mapbox/dark-v11', color: 'primary' },
          { label: 'Satellite', image: 'satellite.png', value: 'mapbox://styles/mapbox/satellite-v9', color: 'primary' },
          { label: 'Satellite Streets', image: 'satellite-streets.png', value: 'mapbox://styles/mapbox/satellite-streets-v12', color: 'primary' },
          { label: 'Navigation Day', image: 'navigation-day.png', value: 'mapbox://styles/mapbox/navigation-day-v1', color: 'primary' },
          { label: 'Navigation Night', image: 'navigation-night.png', value: 'mapbox://styles/mapbox/navigation-night-v1', color: 'primary' }
        ]
      },

      /** Sensor dialog state + selected sensor that drives marker visuals */
      sensors: {
        selected: 'all',
        dialog: false,
        options: ['all']
      },

      /** Unused counter (safe to remove if not used elsewhere) */
      clickCount: 0,

      /** Mapbox instance and current GPS coordinate */
      mapbox: null,
      currentLocation: [],

      /** Toggle states for map overlays/effects */
      hillshadeVisible: true,
      is3D: false,
      buildingsVisible: false,

      /** Placeholder markers array (you are mainly using DOM markers) */
      markers: [],

      /** Marker details dialog state */
      dialog: {
        open: false,
        payload: null
      },

      /** Flood zones overlay configuration */
      flood: {
        visible: true,
        urls: [],
        sourceId: 'floodzones-source',
        fillLayerId: 'floodzones-fill',
        lineLayerId: 'floodzones-outline',
        fillColor: '#1e88e5',
        fillOpacity: 0.35,
        lineColor: '#0d47a1',
        lineWidth: 1
      }
    }
  },

  /**
   * Lifecycle:
   * - index(): loads devices + initializes map
   * - getAuthUser(): loads client flags + enables sensors
   * - watch dialog.open: disables map interactions while device detail dialog is open
   */
  mounted () {
    this.index()
    this.getAuthUser()

    watch(() => this.dialog.open, (open) => {
      if (!this.mapbox) return

      /** Enable all common map interactions */
      const enableAll = () => {
        this.mapbox.scrollZoom.enable()
        this.mapbox.boxZoom.enable()
        this.mapbox.dragRotate.enable()
        this.mapbox.keyboard.enable()
        this.mapbox.doubleClickZoom.enable()
        this.mapbox.touchZoomRotate.enable()
        this.mapbox.dragPan.enable()
      }

      /** Disable all common map interactions (prevents accidental panning/zooming behind dialog) */
      const disableAll = () => {
        this.mapbox.scrollZoom.disable()
        this.mapbox.boxZoom.disable()
        this.mapbox.dragRotate.disable()
        this.mapbox.keyboard.disable()
        this.mapbox.doubleClickZoom.disable()
        this.mapbox.touchZoomRotate.disable()
        this.mapbox.dragPan.disable()
      }

      open ? disableAll() : enableAll()
    })
  },

  /** Cleanup hook: remove map instance to free memory if desired */
  beforeUnmount () {
    // if (this.mapbox) this.mapbox.remove()
  },

  methods: {
    /**
     * getAuthUser()
     * Use:
     * - Fetch authenticated user profile + client feature flags
     * - Save user data to localStorage
     * - Populate sensors.options based on enabled sensors in the client object
     */
    getAuthUser () {
      this.$api.get('/user', {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }
      }).then(response => {
        localStorage.setItem('name', response.data.name)
        localStorage.setItem('email', response.data.email)
        localStorage.setItem('portal', response.data.portal)
        localStorage.setItem('role', response.data.role)
        localStorage.setItem('client', JSON.stringify(response.data.client))

        const c = JSON.parse(JSON.stringify(response.data.client) || '{}')
        const flags = [
          'soil_moisture', 'soil_temperature', 'soil_electrical_conductivity', 'air_temperature', 'air_humidity', 'air_pressure',
          'rain_gauge', 'wind_speed', 'hurricane_severity_index', 'evapotranspiration_rate', 'heat_index', 'visibility',
          'storm_surge', 'water_level', 'water_flow', 'battery'
        ]
        flags.forEach(f => { if (c[f]) this.sensors.options.push(f) })

        /** Hide preloader when user/client config is ready */
        this.preload = false
      })
    },

    onLogout () {
      this.preload = true
      this.$api.post('/app/logout', {
      }, {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      }).then(response => {
        localStorage.removeItem('token')
        this.$router.push('/')
        this.$router.go(0)
        this.preload = false
      }).catch(error => {
        console.log(error)
      })
    },

    /** dateReformat(): UI helper to format timestamps for display */
    dateReformat (param) {
      return date.formatDate(param, 'MMM DD, YYYY - h:mm a')
    },

    /** reformatLabel(): UI helper to make sensor keys readable (snake_case -> UPPERCASE words) */
    reformatLabel (param) {
      return param.replaceAll('_', ' ').toUpperCase()
    },

    /**
     * setCenter(lat, lng)
     * Use:
     * - Rebuilds the Mapbox instance centered at a chosen coordinate (from Search dialog)
     * - Recreates markers + terrain layers + buildings + floodzones
     * Note:
     * - Mapbox center expects [lng, lat]; your params are named (lat, lng) but you pass (row.lng, row.lat)
     */
    setCenter (lat, lng) {
      mapboxgl.accessToken = 'pk.eyJ1Ijoid2VobG9pbnRlcm4iLCJhIjoiY204NWJ2bnY2MmMwcDJscHlkODA0dHdzMiJ9.xGEa71RNXWVrE1QXMuoNLg'

      this.mapbox = new mapboxgl.Map({
        container: this.$refs.mapContainer,
        style: this.map.style,
        center: [lat, lng],
        zoom: 12,
        pitch: 0,
        bearing: 0,
        antialias: true
      })

      this.mapbox.on('load', () => {
        /** Create markers for all devices */
        this.rows.forEach(markerData => {
          const el = document.createElement('div')
          el.className = 'marker'
          el.style.backgroundImage = 'url(/icons/favicon-128x128.png)'
          el.style.width = '100px'
          el.style.height = '100px'
          el.style.backgroundSize = 'cover'

          new mapboxgl.Marker(el)
            .setLngLat([markerData.lng, markerData.lat])
            .addTo(this.mapbox)

          this.attachMarkerHandlers(el, markerData)
        })

        /** Terrain source + hillshade overlay */
        this.mapbox.addSource('mapbox-dem', { type: 'raster-dem', url: 'mapbox://mapbox.terrain-rgb', tileSize: 512, maxzoom: 14 })
        this.mapbox.addLayer({
          id: 'hillshade-layer',
          type: 'hillshade',
          source: 'mapbox-dem',
          layout: { visibility: 'visible' },
          paint: { 'hillshade-exaggeration': 0.5 }
        })

        /** Enable terrain exaggeration */
        this.mapbox.setTerrain({ source: 'mapbox-dem', exaggeration: 1.5 })

        /** Sky atmosphere effect */
        this.mapbox.addLayer({
          id: 'sky',
          type: 'sky',
          paint: {
            'sky-type': 'atmosphere',
            'sky-atmosphere-sun': [0.0, 0.0],
            'sky-atmosphere-sun-intensity': 15
          }
        })

        /** 3D buildings extrusion layer (hidden by default; toggled via dialog) */
        this.mapbox.addLayer({
          id: '3d-buildings',
          source: 'composite',
          'source-layer': 'building',
          filter: ['==', 'extrude', 'true'],
          type: 'fill-extrusion',
          minzoom: 15,
          layout: { visibility: 'none' },
          paint: {
            'fill-extrusion-color': '#aaa',
            'fill-extrusion-height': ['get', 'height'],
            'fill-extrusion-base': ['get', 'min_height'],
            'fill-extrusion-opacity': 0.6
          }
        })

        /** Flood zones overlay */
        this.addFloodzones()
      })
    },

    /**
     * index()
     * Use:
     * - Loads devices from backend
     * - Builds floodzones URL list from devices with geo_json
     * - Subscribes to realtime channels (Laravel Echo) to update latest_record per device
     * - Gets current GPS (Capacitor) and initializes the map centered on user location
     */
    async index () {
      this.$api.get('app/dashboard', {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }
      }).then(async (response) => {
        this.rows = response.data.devices || []
        this.search.rows = response.data.devices || []
        this.preload = false

        /** Build flood zones URL list and bind realtime updates per device */
        this.rows.forEach(v => {
          if (v.geo_json) {
            this.flood.urls.push(this.baseUrl + 'api/geojson/' + v.id)
          }

          this.$echo.channel('device-' + v.uuid).listen('LatestSensorData', (e) => {
            const find = this.rows.find(val => val.uuid === v.uuid)
            if (find) find.latest_record = e.message
          })
        })

        mapboxgl.accessToken = 'pk.eyJ1Ijoid2VobG9pbnRlcm4iLCJhIjoiY204NWJ2bnY2MmMwcDJscHlkODA0dHdzMiJ9.xGEa71RNXWVrE1QXMuoNLg'

        /** Current GPS location (primarily for Capacitor builds) */
        const newPosition = await Geolocation.getCurrentPosition()
        this.currentLocation = [newPosition.coords.longitude, newPosition.coords.latitude]

        /** Create base map */
        this.mapbox = new mapboxgl.Map({
          container: this.$refs.mapContainer,
          style: this.map.style,
          center: [newPosition.coords.longitude, newPosition.coords.latitude],
          zoom: 10,
          pitch: 0,
          bearing: 0,
          antialias: true
        })

        this.mapbox.on('load', () => {
          /** Create markers for each device */
          this.rows.forEach(markerData => {
            const el = document.createElement('div')
            el.className = 'marker'
            el.style.backgroundImage = 'url(/icons/favicon-128x128.png)'
            el.style.width = '100px'
            el.style.height = '100px'
            el.style.backgroundSize = 'cover'

            new mapboxgl.Marker(el)
              .setLngLat([markerData.lng, markerData.lat])
              .addTo(this.mapbox)

            this.attachMarkerHandlers(el, markerData)
          })

          /** Terrain + hillshade + sky */
          this.mapbox.addSource('mapbox-dem', { type: 'raster-dem', url: 'mapbox://mapbox.terrain-rgb', tileSize: 512, maxzoom: 14 })
          this.mapbox.addLayer({
            id: 'hillshade-layer',
            type: 'hillshade',
            source: 'mapbox-dem',
            layout: { visibility: 'visible' },
            paint: { 'hillshade-exaggeration': 0.5 }
          })
          this.mapbox.setTerrain({ source: 'mapbox-dem', exaggeration: 1.5 })
          this.mapbox.addLayer({
            id: 'sky',
            type: 'sky',
            paint: {
              'sky-type': 'atmosphere',
              'sky-atmosphere-sun': [0.0, 0.0],
              'sky-atmosphere-sun-intensity': 15
            }
          })

          /** 3D buildings (hidden by default) */
          this.mapbox.addLayer({
            id: '3d-buildings',
            source: 'composite',
            'source-layer': 'building',
            filter: ['==', 'extrude', 'true'],
            type: 'fill-extrusion',
            minzoom: 15,
            layout: { visibility: 'none' },
            paint: {
              'fill-extrusion-color': '#aaa',
              'fill-extrusion-height': ['get', 'height'],
              'fill-extrusion-base': ['get', 'min_height'],
              'fill-extrusion-opacity': 0.6
            }
          })

          /** Flood zones overlay */
          this.addFloodzones()
        })
      })
    },

    // ------- Flood zones -------

    /**
     * addFloodzones()
     * Use:
     * - Merges multiple GeoJSON files into one FeatureCollection
     * - Adds a Mapbox source + two layers (fill and outline)
     * - Adds click handler to show a popup with polygon properties
     */
    async addFloodzones () {
      // Guard: map must exist
      if (!this.mapbox) return

      // If already added, optionally just refresh data instead of returning
      const existingSource = this.mapbox.getSource(this.flood.sourceId)

      try {
        // --- 1) Fetch all GeoJSONs (parallel) ---
        // Use allSettled so 1 broken URL won't kill the whole merge
        const results = await Promise.allSettled(
          (this.flood.urls || []).map(async (url) => {
            const res = await fetch(url, { cache: 'no-store' })
            if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
            return await res.json()
          })
        )

        // Keep only fulfilled GeoJSON objects
        const geojsonArray = results
          .filter(r => r.status === 'fulfilled')
          .map(r => r.value)
          .filter(g => g && (g.type === 'FeatureCollection' || g.type === 'Feature'))

        // --- 2) Merge into one FeatureCollection ---
        const features = geojsonArray.reduce((all, g) => {
          if (!g) return all

          // If it's a FeatureCollection
          if (g.type === 'FeatureCollection' && Array.isArray(g.features)) {
            all.push(...g.features.filter(f => f && f.type === 'Feature'))
          }

          // If it's a single Feature
          if (g.type === 'Feature') {
            all.push(g)
          }

          return all
        }, [])

        const mergedGeojson = {
          type: 'FeatureCollection',
          features
        }

        // --- 3) Create or update the source ---
        if (existingSource) {
          // Update data if already exists
          existingSource.setData(mergedGeojson)
        } else {
          this.mapbox.addSource(this.flood.sourceId, {
            type: 'geojson',
            data: mergedGeojson
          })
        }

        // --- 4) Add layers only once ---
        if (!this.mapbox.getLayer(this.flood.fillLayerId)) {
          this.mapbox.addLayer({
            id: this.flood.fillLayerId,
            type: 'fill',
            source: this.flood.sourceId,
            layout: { visibility: this.flood.visible ? 'visible' : 'none' },
            paint: {
              'fill-color': this.flood.fillColor,
              'fill-opacity': this.flood.fillOpacity
            }
          })
        }

        if (!this.mapbox.getLayer(this.flood.lineLayerId)) {
          this.mapbox.addLayer({
            id: this.flood.lineLayerId,
            type: 'line',
            source: this.flood.sourceId,
            layout: { visibility: this.flood.visible ? 'visible' : 'none' },
            paint: {
              'line-color': this.flood.lineColor,
              'line-width': this.flood.lineWidth
            }
          })
        }

        // --- 5) Bind events only once (avoid stacking handlers) ---
        // Store handler refs on `this.flood._handlers` so you can unbind later if needed
        if (!this.flood._handlers) this.flood._handlers = {}

        const mapboxglRef = this.mapboxgl || window.mapboxgl

        if (!this.flood._handlers.click) {
          this.flood._handlers.click = (e) => {
            const f = e.features && e.features[0]
            if (!f) return

            const props = f.properties || {}
            const rows = Object.entries(props)
              .map(([k, v]) =>
                `<tr>
                  <td style="padding:4px 8px; opacity:.8">${String(k)}</td>
                  <td style="padding:4px 8px"><b>${String(v)}</b></td>
                </tr>`
              )
              .join('')

            if (!mapboxglRef?.Popup) return

            new mapboxglRef.Popup()
              .setLngLat(e.lngLat)
              .setHTML(`
                <div style="min-width:220px">
                  <div style="font-weight:600; margin-bottom:6px">Flood Zone</div>
                  <table style="width:100%; border-collapse:collapse">${rows}</table>
                </div>
              `)
              .addTo(this.mapbox)
          }

          this.mapbox.on('click', this.flood.fillLayerId, this.flood._handlers.click)
        }

        if (!this.flood._handlers.mouseenter) {
          this.flood._handlers.mouseenter = () => { this.mapbox.getCanvas().style.cursor = 'pointer' }
          this.mapbox.on('mouseenter', this.flood.fillLayerId, this.flood._handlers.mouseenter)
        }

        if (!this.flood._handlers.mouseleave) {
          this.flood._handlers.mouseleave = () => { this.mapbox.getCanvas().style.cursor = '' }
          this.mapbox.on('mouseleave', this.flood.fillLayerId, this.flood._handlers.mouseleave)
        }

        // Optional: quick log to verify merge
        // console.log('Floodzones merged features:', features.length)
      } catch (err) {
        console.error('addFloodzones error:', err)
      }
    },

    /**
     * removeFloodzones()
     * Use:
     * - Completely removes flood layers and source from the map
     * - Useful when you want to fully unload them (not just hide)
     */
    removeFloodzones () {
      if (!this.mapbox) return
      const { fillLayerId, lineLayerId, sourceId } = this.flood
      if (this.mapbox.getLayer(fillLayerId)) this.mapbox.removeLayer(fillLayerId)
      if (this.mapbox.getLayer(lineLayerId)) this.mapbox.removeLayer(lineLayerId)
      if (this.mapbox.getSource(sourceId)) this.mapbox.removeSource(sourceId)
    },

    /**
     * toggleFloodzones()
     * Use:
     * - Shows/hides flood layers by toggling their layout visibility
     * - Keeps source loaded for fast switching
     */
    toggleFloodzones () {
      if (!this.mapbox) return
      this.flood.visible = !this.flood.visible
      ;[this.flood.fillLayerId, this.flood.lineLayerId].forEach(id => {
        if (this.mapbox.getLayer(id)) {
          this.mapbox.setLayoutProperty(id, 'visibility', this.flood.visible ? 'visible' : 'none')
        }
      })
    },

    // ------- Marker dialog helpers -------

    /**
     * openDialog(markerData)
     * Use:
     * - Opens the device details dialog
     * - Passes the clicked marker's device data into MapPopup
     */
    openDialog (markerData) {
      console.log(markerData)
      this.dialog.payload = markerData
      this.dialog.open = true
    },

    /**
     * attachMarkerHandlers(markerEl, markerData)
     * Use:
     * - Adds click + keyboard accessibility to custom DOM markers
     * - Enter/Space triggers the same action as click
     */
    attachMarkerHandlers (markerEl, markerData) {
      markerEl.style.cursor = 'pointer'
      markerEl.addEventListener('click', () => this.openDialog(markerData))

      markerEl.tabIndex = 0
      markerEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') this.openDialog(markerData)
      })
    },

    // ------- Sensor filter updates -------

    /**
     * updateSensor()
     * Use:
     * - Rebuilds all markers based on selected sensor
     * - If a specific sensor is selected, marker icon uses category image and label shows latest value+unit
     * - If "all" is selected, markers fallback to default icon with no label
     */
    updateSensor () {
      /** Remove existing marker DOM nodes */
      document.querySelectorAll('.marker').forEach(el => el.remove())

      /** Recreate markers for each device */
      this.rows.forEach(markerData => {
        let bg = 'x'
        let innerVal = 'x'
        const latest = markerData.latest_record || {}
        const sel = this.sensors.selected

        /** Reads category JSON and returns its img field (fallback to default icon) */
        const pick = (key) => latest[key] ? JSON.parse(latest[key]).img : 'url(/icons/favicon-128x128.png)'

        /** Per-sensor mapping: choose icon category + label value */
        if (sel === 'soil_moisture') {
          bg = pick('soil_moisture_category')
          innerVal = latest.soil_moisture ? latest.soil_moisture + '' + (latest.soil_moisture_category ? JSON.parse(latest.soil_moisture_category).unit : '') : 0
        }
        if (sel === 'soil_temperature') {
          bg = pick('soil_temperature_category')
          innerVal = latest.soil_temperature ? latest.soil_temperature + '' + (latest.soil_temperature_category ? JSON.parse(latest.soil_temperature_category).unit : '') : 0
        }
        if (sel === 'soil_electrical_conductivity') {
          bg = pick('soil_electrical_conductivity_category')
          innerVal = latest.soil_electrical_conductivity ? latest.soil_electrical_conductivity + '' + (latest.soil_electrical_conductivity_category ? JSON.parse(latest.soil_electrical_conductivity_category).unit : '') : 0
        }
        if (sel === 'air_temperature') {
          bg = pick('air_temperature_category')
          innerVal = latest.air_temperature ? latest.air_temperature + '' + (latest.air_temperature_category ? JSON.parse(latest.air_temperature_category).unit : '') : 0
        }
        if (sel === 'air_humidity') {
          bg = pick('air_humidity_category')
          innerVal = latest.air_humidity ? latest.air_humidity + '' + (latest.air_humidity_category ? JSON.parse(latest.air_humidity_category).unit : '') : 0
        }
        if (sel === 'air_pressure') {
          bg = pick('air_pressure_category')
          innerVal = latest.air_pressure ? latest.air_pressure + '' + (latest.air_pressure_category ? JSON.parse(latest.air_pressure_category).unit : '') : 0
        }
        if (sel === 'rain_gauge') {
          bg = pick('rain_gauge_category')
          innerVal = latest.rain_gauge ? latest.rain_gauge + '' + (latest.rain_gauge_category ? JSON.parse(latest.rain_gauge_category).unit : '') : 0
        }
        if (sel === 'wind_speed') {
          bg = pick('wind_speed_category')
          innerVal = latest.wind_speed ? latest.wind_speed + '' + (latest.wind_speed_category ? JSON.parse(latest.wind_speed_category).unit : '') : 0
        }
        if (sel === 'hurricane_severity_index') {
          bg = pick('hurricane_severity_index_category')
          innerVal = latest.hurricane_severity_index ? latest.hurricane_severity_index + '' + (latest.hurricane_severity_index_category ? JSON.parse(latest.hurricane_severity_index_category).unit : '') : 0
        }
        if (sel === 'evapotranspiration_rate') {
          bg = pick('evapotranspiration_rate_category')
          innerVal = latest.evapotranspiration_rate ? latest.evapotranspiration_rate + '' + (latest.evapotranspiration_rate_category ? JSON.parse(latest.evapotranspiration_rate_category).unit : '') : 0
        }
        if (sel === 'heat_index') {
          bg = pick('heat_index_category')
          innerVal = latest.heat_index ? latest.heat_index + '' + (latest.heat_index_category ? JSON.parse(latest.heat_index_category).unit : '') : 0
        }
        if (sel === 'visibility') {
          bg = pick('visibility_category')
          innerVal = latest.visibility ? latest.visibility + '' + (latest.visibility_category ? JSON.parse(latest.visibility_category).unit : '') : 0
        }
        if (sel === 'storm_surge') {
          bg = pick('storm_surge_category')
          innerVal = latest.storm_surge ? latest.storm_surge + '' + (latest.storm_surge_category ? JSON.parse(latest.storm_surge_category).unit : '') : 0
        }
        if (sel === 'water_level') {
          bg = pick('water_level_category')
          innerVal = latest.water_level ? latest.water_level + '' + (latest.water_level_category ? JSON.parse(latest.water_level_category).unit : '') : 0
        }
        if (sel === 'water_flow') {
          bg = pick('water_flow_category')
          innerVal = latest.water_flow ? latest.water_flow + '' + (latest.water_flow_category ? JSON.parse(latest.water_flow_category).unit : '') : 0
        }
        if (sel === 'battery') {
          bg = 'battery.png'
          innerVal = latest.battery ? latest.battery + '' + (latest.battery_category ? JSON.parse(latest.battery_category).unit : '') : 0
        }

        /** Create marker DOM element and apply selected icon */
        const el = document.createElement('div')
        el.className = 'marker'
        el.style.backgroundImage = bg === 'x' || bg == null ? 'url(/icons/favicon-128x128.png)' : `url(/category/${bg})`
        el.style.width = bg === 'x' ? '100px' : '75px'
        el.style.height = bg === 'x' ? '100px' : '75px'
        el.style.backgroundSize = 'cover'

        /** Add label under marker when a specific sensor is selected */
        if (sel !== 'all') {
          const inner = document.createElement('div')
          inner.className = 'marker-label'
          inner.innerText = innerVal

          inner.style.position = 'absolute'
          inner.style.bottom = '-30px'
          inner.style.left = '50%'
          inner.style.transform = 'translateX(-50%)'
          inner.style.color = '#fff'
          inner.style.fontSize = '12px'
          inner.style.fontWeight = 'bold'
          inner.style.background = 'rgba(0,0,0,0.5)'
          inner.style.padding = '2px 4px'
          inner.style.borderRadius = '4px'

          el.appendChild(inner)
        }

        /** Add marker to map */
        new mapboxgl.Marker(el)
          .setLngLat([markerData.lng, markerData.lat])
          .addTo(this.mapbox)

        /** Bind click handlers to open device dashboard */
        this.attachMarkerHandlers(el, markerData)
      })
    },

    /**
     * changeStyle()
     * Use:
     * - Updates Mapbox base style (streets/satellite/etc.)
     * - Re-adds custom layers because style change removes them
     * - Rebuilds markers to restore custom DOM markers after style reload
     */
    changeStyle () {
      if (!this.mapbox) return

      this.mapbox.setStyle(this.map.style)

      this.mapbox.once('styledata', () => {
        this.mapbox.once('idle', () => {
          /** Re-add DEM source + hillshade + terrain + sky */
          if (!this.mapbox.getSource('mapbox-dem')) {
            this.mapbox.addSource('mapbox-dem', { type: 'raster-dem', url: 'mapbox://mapbox.terrain-rgb', tileSize: 512, maxzoom: 14 })
            this.mapbox.addLayer({
              id: 'hillshade-layer',
              type: 'hillshade',
              source: 'mapbox-dem',
              layout: { visibility: this.hillshadeVisible ? 'visible' : 'none' },
              paint: { 'hillshade-exaggeration': 0.5 }
            })
            this.mapbox.setTerrain({ source: 'mapbox-dem', exaggeration: 1.5 })

            if (!this.mapbox.getLayer('sky')) {
              this.mapbox.addLayer({
                id: 'sky',
                type: 'sky',
                paint: {
                  'sky-type': 'atmosphere',
                  'sky-atmosphere-sun': [0.0, 0.0],
                  'sky-atmosphere-sun-intensity': 15
                }
              })
            }
          }

          /** Re-add buildings layer and restore visibility state */
          if (!this.mapbox.getLayer('3d-buildings')) {
            this.mapbox.addLayer({
              id: '3d-buildings',
              source: 'composite',
              'source-layer': 'building',
              filter: ['==', 'extrude', 'true'],
              type: 'fill-extrusion',
              minzoom: 15,
              layout: { visibility: this.buildingsVisible ? 'visible' : 'none' },
              paint: {
                'fill-extrusion-color': '#aaa',
                'fill-extrusion-height': ['get', 'height'],
                'fill-extrusion-base': ['get', 'min_height'],
                'fill-extrusion-opacity': 0.6
              }
            })
          }

          /** Re-add floodzones if enabled and not yet present */
          if (this.flood.visible && !this.mapbox.getSource(this.flood.sourceId)) {
            this.addFloodzones()
          }

          /** Restore markers after style change */
          this.updateSensor()
        })
      })
    },

    /** togglePitch(): switches camera pitch between 0 and 60 degrees */
    togglePitch () {
      if (!this.mapbox) return
      this.is3D = !this.is3D
      this.mapbox.easeTo({ pitch: this.is3D ? 60 : 0, duration: 1000 })
    },

    /** toggleBuildings(): shows/hides the 3d-buildings layer */
    toggleBuildings () {
      if (!this.mapbox.getLayer('3d-buildings')) return
      this.buildingsVisible = !this.buildingsVisible
      this.mapbox.setLayoutProperty('3d-buildings', 'visibility', this.buildingsVisible ? 'visible' : 'none')
    },

    /** toggleHillshade(): shows/hides hillshade layer and updates hillshadeVisible flag */
    toggleHillshade () {
      if (!this.mapbox.getLayer('hillshade-layer')) return
      const current = this.mapbox.getLayoutProperty('hillshade-layer', 'visibility')
      const newVisibility = current === 'visible' ? 'none' : 'visible'
      this.mapbox.setLayoutProperty('hillshade-layer', 'visibility', newVisibility)
      this.hillshadeVisible = newVisibility === 'visible'
    }
  },

  computed: {
    /** client(): reads client JSON string from localStorage */
    client () {
      return localStorage.getItem('client')
    },

    /**
     * baseUrl(): base API URL for building asset links like geo_json paths
     * Uses Quasar/Vite env variable (ensure it's defined in your build env)
     */
    baseUrl () {
      return process.env.API_BASE_URL
    },

    /**
     * filteredDevices()
     * Use:
     * - Filters the device list based on search.filter
     * - Matches across name/location fields (region/province/city/barangay) and lat/lng
     */
    filteredDevices () {
      const q = (this.search.filter || '').trim().toLowerCase()
      if (!q) return this.search.rows

      return this.search.rows.filter(r => {
        const haystack = [
          r.name,
          r.lat,
          r.lng,
          r.region,
          r.province,
          r.city,
          r.barangay
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        return haystack.includes(q)
      })
    }
  }
})
</script>

<style scoped>
/* Drawer container: column layout so footer stays pinned and content can scroll */
.drawer-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* Scroll region inside drawer (logo + menu) */
.drawer-content {
  flex: 1;
}

/* Drawer footer area spacing */
.drawer-footer {
  padding: 10px;
}

/* Avatar images scaling inside q-avatar */
.avatar-img {
  width: 80% !important;
  height: 80% !important;
  object-fit: contain;
}

/* Optional card width helper */
.menu-card {
  width: 300px;
}

/* Marker focus outline for keyboard accessibility */
.marker:focus { outline: 2px solid rgba(0,0,0,.25); outline-offset: 2px; }

/* Hide Mapbox controls/attribution (note: Mapbox ToS may require attribution depending on usage) */
.mapboxgl-ctrl-bottom-left {
  display: none;
}
.mapboxgl-ctrl-attrib-inner {
  display: none;
}

/* Sticky dialog header bar: keeps q-bar visible while scrolling dialog content */
.q-bar {
  position: sticky;
  top: 0;
  z-index: 1;
}
</style>
