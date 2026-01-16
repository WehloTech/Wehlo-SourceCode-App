<!--
  MarkerPopUp.vue
  WHAT THIS COMPONENT IS USED FOR:
  - Main “device/station detail” popup/page that shows:
    1) A HERO header card (device name + location + latest timestamp + copy coordinates)
    2) A tabbed section below (Data table, Analytics charts, SMS recipients)
    3) A right-side “Live Metrics” panel showing the latest values per enabled sensor
  - Pulls the device’s sensor history via API: GET app/devices/{uuid}/sensors
  - Uses localStorage.client (feature flags) to decide which sensor metrics to display.
  - Retains your category images by reading `*_category` JSON (img/unit/name/description).
  - Shows a special “Rain Gauge result” overlay inside the hero illustration area.
-->

<template>
  <div class="q-pa-md">
    <div class="row q-col-gutter-md">

      <!-- LEFT COLUMN (MAIN CONTENT)
        Used for:
        - Hero device overview card
        - Loading skeleton while fetching rows
        - Tabbed view for Data / Analytics / SMS
      -->
      <div class="col-12 col-md-8 col-lg-9">

        <!-- HERO CARD
          Used for:
          - Display device name + location breakdown
          - Show latest record timestamp
          - Provide Copy Coordinates action
          - Show decorative clouds + sun illustration
          - Show Rain Gauge overlay (category image + value + unit + status)
        -->
        <q-card class="hero-card overflow-hidden">
          <div class="row">

            <!-- HERO LEFT: DEVICE TEXT DETAILS -->
            <div class="col-12 col-sm-7 q-pa-lg">
              <!-- Device name + logo -->
              <div class="text-h4 text-weight-bold text-grey-9">
                <q-btn flat color="white">
                  <q-avatar size="65px" square>
                    <img src="/logo.png" width="65px" />
                  </q-avatar>
                </q-btn>
                {{ device?.name || 'Station' }}
              </div>

              <!-- Device location display -->
              <div class="text-body2 text-grey-8 q-mt-sm">
                <span>{{ device?.region }}</span>
                <span v-if="device?.province"> / {{ device.province }}</span>
                <span v-if="device?.city"> / {{ device.city }}</span>
                <span v-if="device?.barangay"> / {{ device.barangay }}</span>
              </div>

              <!-- Latest timestamp info -->
              <div class="q-mt-lg">
                <div class="text-subtitle1 text-weight-bold text-grey-9">
                  {{ latestTs ? reformatDataAndTime(latestTs) : '—' }}
                </div>
                <div class="text-caption text-grey-7">
                  Latest sensor snapshot & computed advisories
                </div>
              </div>

              <!-- Copy coordinates action -->
              <div class="row items-center q-mt-md q-gutter-sm">
                <q-btn
                  outline
                  color="primary"
                  icon="content_copy"
                  label="Copy Coordinates"
                  @click="copyCoords"
                />
                <q-chip color="grey-3" text-color="grey-9" icon="place">
                  {{ device?.lat }}, {{ device?.lng }}
                </q-chip>
              </div>
            </div>

            <!-- HERO RIGHT: ILLUSTRATION + RAIN GAUGE OVERLAY -->
            <div class="col-12 col-sm-5 hero-illustration">
              <!-- Decorative background (sun + clouds) -->
              <div class="hero-cloud">
                <div class="sun"></div>
                <div class="cloud c1"></div>
                <div class="cloud c2"></div>
              </div>

              <!-- RAIN GAUGE RESULT OVERLAY
                Used to show the rain gauge value + unit + status using category json:
                latest.rain_gauge_category -> { img, unit, name }
              -->
              <div class="rain-gauge-box" v-if="rainGauge">
                <img
                  v-if="rainGauge.img"
                  :src="'/category/' + rainGauge.img"
                  class="rain-icon"
                />

                <div class="rain-value">
                  {{ rainGauge.value }}
                  <span class="rain-unit">{{ rainGauge.unit }}</span>
                </div>

                <div class="rain-status">
                  {{ rainGauge.status }}
                </div>
              </div>
            </div>
          </div>
        </q-card>

        <div class="q-mt-md" v-if="$q.screen.lt.sm">
          <q-card bordered class="shadow-0 rounded-borders" v-if="device">
            <q-card-section class="bg-blue-6 text-white">
              <div class="text-subtitle1 text-weight-bold">Live Metrics</div>
              <div class="text-caption text-white">
                Latest record: {{ latestTs ? reformatDataAndTime(latestTs) : '—' }}
              </div>
            </q-card-section>

            <!-- Metrics list (only when latest_record exists) -->
            <q-card-section class="q-pa-sm" v-if="device.latest_record">
              <q-list separator>
                <q-item
                  v-for="m in metricList"
                  :key="m.key"
                  clickable
                  class="metric-item"
                  @click="selectedSensor = m.key"
                >
                  <!-- CATEGORY IMAGE (retained behavior)
                    Reads image filename from category JSON: cat.img
                  -->
                  <q-item-section avatar>
                    <q-avatar rounded size="46px" class="bg-transparent">
                      <img
                        v-if="m.img"
                        :src="'/category/' + m.img"
                        style="width:100%;height:100%;object-fit:contain;"
                      />
                      <q-icon v-else name="insights" size="40px" color="grey-7" />
                    </q-avatar>
                  </q-item-section>

                  <!-- Sensor label + category description -->
                  <q-item-section>
                    <q-item-label class="text-caption text-grey-7 text-weight-bold">
                      {{ reformatLabel(m.key) }}
                    </q-item-label>
                    <q-item-label caption class="text-grey-7">
                      {{ m.desc || '—' }}
                    </q-item-label>
                  </q-item-section>

                  <!-- Value + unit + status -->
                  <q-item-section side>
                    <q-item-label caption class="text-weight-bold text-dark">
                      {{ m.value }} <span v-if="m.unit">{{ m.unit }}</span>
                    </q-item-label>
                    <q-item-label caption class="text-weight-medium">
                      {{ m.status || '—' }}
                    </q-item-label>
                  </q-item-section>
                </q-item>

                <!-- Empty state if no enabled sensors / no metrics -->
                <div v-if="!metricList.length" class="text-caption text-grey-7 q-pa-sm">
                  No metrics available.
                </div>
              </q-list>
            </q-card-section>

            <!-- Latest record missing -->
            <q-card-section v-else class="text-caption text-grey-7">
              No latest record.
            </q-card-section>
          </q-card>
        </div>

        <!-- LOADING SKELETONS
          Used while sensor history is still being fetched (preload === true).
        -->
        <div v-if="preload">
          <q-card-actions align="left" class="q-gutter-md q-pt-md">
            <q-skeleton type="QBtn" />
            <q-skeleton type="QBtn" />
            <q-skeleton type="QBtn" />
          </q-card-actions>
          <q-skeleton height="200px" square />
        </div>

        <!-- TABS CONTENT
          Used after load is complete:
          - Data: table of sensor readings
          - Analytics: charts & insights
          - SMS: manage mobile numbers for SMS alerts
        -->
        <q-card class="q-mt-md shadow-1 rounded-borders" v-else>
          <!-- Tabs navigation -->
          <q-tabs
            v-model="page"
            dense
            class="text-grey"
            active-color="blue-6"
            indicator-color="blue-6"
            narrow-indicator
            align="left"
          >
            <q-tab name="Data" label="Data" />
            <q-tab name="Analytics" label="Analytics" />
            <q-tab name="SMS" label="SMS" />
          </q-tabs>

          <q-separator />

          <!-- Tab panels -->
          <q-tab-panels v-model="page" animated>
            <!-- Data table -->
            <q-tab-panel name="Data">
              <SensorsTable v-bind:rows="rows" />
            </q-tab-panel>

            <!-- Analytics charts -->
            <q-tab-panel name="Analytics">
              <Analytics v-bind:rows="rows" />
            </q-tab-panel>

            <!-- SMS recipients -->
            <q-tab-panel name="SMS">
              <SMS v-bind:uuid="device.uuid" />
            </q-tab-panel>
          </q-tab-panels>
        </q-card>
      </div>

      <!-- RIGHT COLUMN (LIVE METRICS)
        Used for:
        - A quick view of the latest values for each enabled sensor
        - Shows category image + unit + status + short description from *_category JSON
        - Clicking an item can set selectedSensor (for future use, e.g. auto-switch chart)
      -->
      <div class="col-12 col-md-4 col-lg-3" v-if="$q.screen.gt.sm">
        <q-card bordered class="shadow-0 rounded-borders" v-if="device">
          <q-card-section class="bg-blue-6 text-white">
            <div class="text-subtitle1 text-weight-bold">Live Metrics</div>
            <div class="text-caption text-white">
              Latest record: {{ latestTs ? reformatDataAndTime(latestTs) : '—' }}
            </div>
          </q-card-section>

          <!-- Metrics list (only when latest_record exists) -->
          <q-card-section class="q-pa-sm" v-if="device.latest_record">
            <q-list separator>
              <q-item
                v-for="m in metricList"
                :key="m.key"
                clickable
                class="metric-item"
                @click="selectedSensor = m.key"
              >
                <!-- CATEGORY IMAGE (retained behavior)
                  Reads image filename from category JSON: cat.img
                -->
                <q-item-section avatar>
                  <q-avatar rounded size="46px" class="bg-transparent">
                    <img
                      v-if="m.img"
                      :src="'/category/' + m.img"
                      style="width:100%;height:100%;object-fit:contain;"
                    />
                    <q-icon v-else name="insights" size="40px" color="grey-7" />
                  </q-avatar>
                </q-item-section>

                <!-- Sensor label + category description -->
                <q-item-section>
                  <q-item-label class="text-caption text-grey-7 text-weight-bold">
                    {{ reformatLabel(m.key) }}
                  </q-item-label>
                  <q-item-label caption class="text-grey-7">
                    {{ m.desc || '—' }}
                  </q-item-label>
                </q-item-section>

                <!-- Value + unit + status -->
                <q-item-section side>
                  <q-item-label caption class="text-weight-bold text-dark">
                    {{ m.value }} <span v-if="m.unit">{{ m.unit }}</span>
                  </q-item-label>
                  <q-item-label caption class="text-weight-medium">
                    {{ m.status || '—' }}
                  </q-item-label>
                </q-item-section>
              </q-item>

              <!-- Empty state if no enabled sensors / no metrics -->
              <div v-if="!metricList.length" class="text-caption text-grey-7 q-pa-sm">
                No metrics available.
              </div>
            </q-list>
          </q-card-section>

          <!-- Latest record missing -->
          <q-card-section v-else class="text-caption text-grey-7">
            No latest record.
          </q-card-section>
        </q-card>
      </div>

    </div>
  </div>
</template>

<script>
import SensorsTable from 'components/SensorsTable.vue'
import Analytics from 'components/Analytics.vue'
import SMS from 'components/SMS.vue'
import { date } from 'quasar'

export default {
  name: 'MarkerPopUp',

  // Props:
  // - device: selected station/device object (contains uuid, coords, latest_record, etc.)
  // - sensor: initial selected sensor key (used to highlight/drive analytics later)
  props: ['name', 'uuid', 'sensor', 'data', 'device'],

  components: {
    SensorsTable,
    Analytics,
    SMS
  },

  data () {
    return {
      tab: 'Dashboard', // (not used in template now) kept for compatibility if you had old tabs
      page: 'Data', // controls q-tabs/q-tab-panels
      selectedSensor: this.sensor, // tracks which sensor the user clicked in live metrics list
      rows: [], // holds historical sensor readings loaded from API
      preload: true // true while loading history
    }
  },

  computed: {
    // Client config flags stored in localStorage as JSON string
    client () {
      return localStorage.getItem('client')
    },

    // Latest record from device (single snapshot)
    latest () {
      return (this.device && this.device.latest_record) ? this.device.latest_record : {}
    },

    // Timestamp of latest record (supports different backend key naming)
    latestTs () {
      return this.latest?.created_at || this.latest?.timestamp || null
    },

    /**
     * METRIC LIST (Right panel)
     * Used to build the Live Metrics rows:
     * - Checks if the sensor is enabled in localStorage.client
     * - Pulls value from latest_record
     * - Pulls category details from latest_record[key + '_category'] JSON string/object
     */
    metricList () {
      const c = this.safeJson(this.client) || {}
      const latest = this.latest || {}

      const keys = [
        'soil_moisture',
        'soil_temperature',
        'soil_electrical_conductivity',
        'air_temperature',
        'air_humidity',
        'air_pressure',
        'rain_gauge',
        'wind_speed',
        'hurricane_severity_index',
        'evapotranspiration_rate',
        'heat_index',
        'visibility',
        'storm_surge',
        'water_level',
        'water_flow',
        'battery'
      ]

      return keys
        .filter(key => !!c[key]) // show only enabled sensors
        .map(key => {
          const cat = this.safeJson(latest[key + '_category']) || {}

          return {
            key,
            img: cat.img || null, // category image filename
            unit: cat.unit || '', // unit of measurement
            status: cat.name || '', // category label/status
            desc: cat.description || '', // description text
            value: (latest[key] !== null && latest[key] !== undefined && latest[key] !== '')
              ? latest[key]
              : '—'
          }
        })
    },

    /**
     * RAIN GAUGE BOX (Hero overlay)
     * Used to show a single "rain gauge summary" inside the hero illustration.
     */
    rainGauge () {
      const latest = this.latest || {}
      const cat = this.safeJson(latest.rain_gauge_category) || {}

      if (latest.rain_gauge === null || latest.rain_gauge === undefined) {
        return null
      }

      return {
        value: latest.rain_gauge,
        unit: cat.unit || '',
        status: cat.name || '',
        img: cat.img || null
      }
    }
  },

  // Load sensor history as soon as the component mounts
  created () {
    this.index()
  },

  methods: {
    /**
     * Loads historical sensors data for this device
     * Response expected: { sensors: [...] }
     */
    index () {
      this.$api.get('app/devices/' + this.device.uuid + '/sensors').then(response => {
        this.rows = response.data.sensors
        this.preload = false
      })
    },

    // Formats sensor keys for UI display: "soil_moisture" -> "SOIL MOISTURE"
    reformatLabel (param) {
      return String(param || '').replaceAll('_', ' ').toUpperCase()
    },

    // Formats datetime for UI display
    reformatDataAndTime (param) {
      return date.formatDate(param, 'MMMM DD, YYYY - h:mm a')
    },

    // Safe JSON parser for localStorage/client flags and *_category fields
    safeJson (v) {
      try {
        if (!v) return null
        if (typeof v === 'object') return v
        return JSON.parse(v)
      } catch (e) {
        return null
      }
    },

    // Copies device coordinates to clipboard (quick paste to maps / reports)
    copyCoords () {
      const text = `${this.device?.lat}, ${this.device?.lng}`
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
      }
    }
  }
}
</script>

<style scoped>
/* HERO CARD
  Used to create a “weather dashboard” style hero with smooth rounded edges and soft gradient.
*/
.hero-card {
  border-radius: 18px;
  box-shadow: 0 10px 25px rgba(0,0,0,.08);
  background: linear-gradient(135deg, #bfe9ff 0%, #eaf7ff 55%, #ffffff 100%);
}

/* HERO ILLUSTRATION AREA
  Used to hold sun/cloud decorative layers + the rain gauge overlay box.
*/
.hero-illustration {
  min-height: 220px;
  position: relative;
  background: linear-gradient(135deg, rgba(255,255,255,.4), rgba(255,255,255,.1));
}

/* Decorative container */
.hero-cloud {
  position: absolute;
  inset: 0;
}

/* Sun circle decoration */
.sun {
  position: absolute;
  width: 90px;
  height: 90px;
  border-radius: 999px;
  background: #ffd54f;
  top: 35px;
  right: 45px;
  box-shadow: 0 12px 24px rgba(255,213,79,.35);
}

/* Cloud shapes */
.cloud {
  position: absolute;
  background: #ffffff;
  border-radius: 999px;
  box-shadow: 0 12px 24px rgba(0,0,0,.06);
}
.cloud.c1 {
  width: 170px;
  height: 70px;
  top: 80px;
  right: 80px;
}
.cloud.c2 {
  width: 230px;
  height: 90px;
  top: 105px;
  right: 30px;
  opacity: .9;
}

/* Live metric list row hover style */
.metric-item {
  border-radius: 12px;
}
.metric-item:hover {
  background: rgba(33, 150, 243, 0.06);
}

/* Rain gauge overlay card inside hero illustration */
.rain-gauge-box {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  background: rgba(255, 255, 255, 0.85);
  padding: 10px 14px;
  border-radius: 14px;
  box-shadow: 0 8px 20px rgba(0,0,0,.12);
  min-width: 140px;
}

/* Rain gauge category icon */
.rain-icon {
  width: 40px;
  height: 40px;
  object-fit: contain;
  margin-bottom: 4px;
}

/* Main rain value (highlighted) */
.rain-value {
  font-size: 22px;
  font-weight: 700;
  color: #1976d2;
  line-height: 1.2;
}

/* Unit text next to value */
.rain-unit {
  font-size: 13px;
  margin-left: 2px;
}

/* Category/status label */
.rain-status {
  font-size: 12px;
  color: #555;
  margin-top: 2px;
}
</style>
