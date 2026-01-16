<!--
  - Shows a multi-sensor dashboard where each sensor has its own ECharts chart card.
  - Supports time filtering (Last 24h / 7d / 30d / Custom date range).
  - Lazily mounts charts only when each card becomes visible (Intersection Observer) for performance.
  - Reads sensor enable/disable flags from localStorage.client (e.g., {"soil_moisture":true,"rain_gauge":false}).
-->

<template>
  <div>
    <!-- HEADER / FILTERS
      Used for:
      - Displaying dashboard title + summary counts (charts + records)
      - Selecting a date range window for the chart data
      - Showing date pickers when "Custom range" is selected
    -->
    <div class="row items-center q-col-gutter-md q-mb-md">
      <div class="col-12 col-md-6">
        <div class="text-h6 text-weight-bold">Sensors Dashboard</div>
        <div class="text-caption text-grey-7">
          <!-- visibleSensors = sensors enabled via localStorage.client -->
          {{ visibleSensors.length }} charts • {{ filteredRows.length }} records
        </div>
      </div>

      <div class="col-12 col-md-6">
        <div class="row justify-end q-col-gutter-sm items-center">
          <!-- RANGE SELECT
            Used to switch between 24h / 7d / 30d / custom.
            Changes here recompute filteredRows -> rebuildSeries -> charts update.
          -->
          <div class="col-12 col-sm-auto">
            <q-select
              dense
              outlined
              v-model="range"
              :options="rangeOptions"
              label="Range"
              emit-value
              map-options
            />
          </div>

          <!-- CUSTOM RANGE UI
            Used to pick start/end date, then apply to filter chart data.
          -->
          <template v-if="range === 'custom'">
            <div class="col-12 col-sm-auto">
              <!-- FROM DATE -->
              <q-input dense outlined v-model="customRange.from" label="From" readonly>
                <template v-slot:append>
                  <q-icon name="event" class="cursor-pointer">
                    <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                      <!-- q-date outputs YYYY-MM-DD because of mask -->
                      <q-date v-model="customRange.from" mask="YYYY-MM-DD">
                        <div class="row items-center justify-end q-gutter-sm q-pa-sm">
                          <q-btn flat label="OK" v-close-popup />
                        </div>
                      </q-date>
                    </q-popup-proxy>
                  </q-icon>
                </template>
              </q-input>
            </div>

            <div class="col-12 col-sm-auto">
              <!-- TO DATE -->
              <q-input dense outlined v-model="customRange.to" label="To" readonly>
                <template v-slot:append>
                  <q-icon name="event" class="cursor-pointer">
                    <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                      <q-date v-model="customRange.to" mask="YYYY-MM-DD">
                        <div class="row items-center justify-end q-gutter-sm q-pa-sm">
                          <q-btn flat label="OK" v-close-popup />
                        </div>
                      </q-date>
                    </q-popup-proxy>
                  </q-icon>
                </template>
              </q-input>
            </div>

            <div class="col-12 col-sm-auto">
              <!-- APPLY BUTTON
                Used to lock-in the selected custom dates and rebuild the series.
                Disabled until both dates are selected.
              -->
              <q-btn
                color="primary"
                label="Apply"
                @click="applyCustomRange"
                :disable="!customRange.from || !customRange.to"
              />
            </div>
          </template>

          <!-- OPTIONAL ANIMATION TOGGLE (disabled in your template)
            Would control ECharts animation via `animate`.
          -->
          <!-- <div class="col-12 col-sm-auto">
            <q-toggle v-model="animate" label="Animation" />
          </div> -->
        </div>
      </div>
    </div>

    <!-- CHARTS GRID
      Used to:
      - Render one card per enabled sensor
      - Show latest value badge + latest category name
      - Lazily mount v-chart only when card enters viewport
    -->
    <div class="row q-col-gutter-md">
      <div
        v-for="s in visibleSensors"
        :key="s.key"
        class="col-12 col-sm-12 col-md-6 col-lg-4"
      >
        <q-card class="fit watermark" >
          <!-- CARD TOP BAR: sensor label + latest value badge -->
          <q-bar class="bg-grey-2">
            <div class="text-weight-medium ellipsis">{{ s.label }}</div>
            <q-space />

            <!-- LATEST VALUE BADGE
              Used to show the most recent non-null sensor reading for that sensor key.
            -->
            <q-badge v-if="latestValue(s.key) !== null" outline color="primary">
              {{ formatValue(latestValue(s.key)) }} {{ unitFor(s.key) }}
            </q-badge>
            <q-btn
              dense
              flat
              icon="download"
              @click="downloadChart(s.key, s.label)"
              :disable="!visibleMap[s.key]"
            >
              <q-tooltip>Download PNG</q-tooltip>
            </q-btn>
          </q-bar>

          <q-separator />

          <!-- CATEGORY LINE
            Used to show the latest classification name (if your API returns category JSON per reading)
            Example: row.soil_moisture_category = {"name":"Wet","unit":"%"}
          -->
          <q-card-section class="q-px-sm q-pt-sm q-pb-none">
            <div class="text-caption text-grey-8 ellipsis">
              <span class="text-grey-6">Category: </span>
              <span>{{ latestCategoryName(s.key) || '—' }}</span>
            </div>
          </q-card-section>

          <!-- CHART AREA
            Used to:
            - Render a placeholder until the card is visible (lazy loading)
            - Mount v-chart only after intersection triggers visibleMap[s.key] = true
          -->
          <q-card-section class="q-pa-sm">
            <div class="chart-wrap" v-intersection="(entry) => onIntersect(s.key, entry)">
              <!-- PLACEHOLDER while not yet visible -->
              <div
                v-if="!visibleMap[s.key]"
                class="column items-center justify-center full-height text-grey-6"
              >
                <q-icon name="insights" size="28px" class="q-mb-sm" />
                <div class="text-caption">Loading when visible…</div>
              </div>

              <!-- ECHARTS COMPONENT (vue-echarts)
                Used to render sensor chart once visible.
                chartOption(s) returns ECharts option for this sensor.
              -->
              <v-chart
                v-else
                :option="chartOption(s)"
                :ref="'chart_' + s.key"
                autoresize
                style="height: 220px; width: 100%;"
              />
            </div>
          </q-card-section>

          <q-separator />

          <!-- FOOTER RANGE LABEL
            Used to show what time window the user is currently viewing (e.g., Last 24 hours or custom dates).
          -->
          <q-card-section class="q-py-xs q-px-sm">
            <div class="row items-center">
              <div class="text-caption text-grey-7">{{ rangeLabel }}</div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- EMPTY STATE
        Used to warn when no sensors are enabled in localStorage.client.
      -->
      <div v-if="visibleSensors.length === 0" class="col-12">
        <q-banner class="bg-grey-2 text-grey-9">
          No sensors enabled in <b>localStorage.client</b>.
        </q-banner>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SensorsCharts',

  props: {
    // rows: array of sensor readings from API (each row has created_at + sensor keys)
    rows: { type: Array, default: () => [] },

    // timeKey: which field holds the timestamp in each row (default created_at)
    timeKey: { type: String, default: 'created_at' }
  },

  data () {
    return {
      // Controls whether ECharts animates when rendering
      animate: true,

      // Selected range option: '24h' | '7d' | '30d' | 'custom'
      range: '24h',

      // Range dropdown options
      rangeOptions: [
        { label: 'Last 24 hours', value: '24h' },
        { label: 'Last 7 days', value: '7d' },
        { label: 'Last 30 days', value: '30d' },
        { label: 'Custom range', value: 'custom' }
      ],

      // Temporary date picker model values (before user clicks Apply)
      customRange: { from: null, to: null },

      // Applied custom dates (the “locked in” range used by filtering)
      customApplied: { from: null, to: null },

      // Lazy rendering map: visibleMap[sensorKey] = true once in viewport
      visibleMap: {},

      // Master list of all sensors supported by this dashboard
      // key must match row fields (e.g., row.soil_moisture)
      sensors: [
        { key: 'soil_moisture', label: 'Soil Moisture', type: 'line' },
        { key: 'soil_temperature', label: 'Soil Temperature', type: 'line' },
        { key: 'soil_electrical_conductivity', label: 'Soil EC', type: 'line' },
        { key: 'air_temperature', label: 'Air Temperature', type: 'line' },
        { key: 'air_humidity', label: 'Air Humidity', type: 'line' },
        { key: 'air_pressure', label: 'Air Pressure', type: 'line' },
        { key: 'rain_gauge', label: 'Rain Gauge', type: 'bar' },
        { key: 'wind_speed', label: 'Wind Speed', type: 'line' },
        { key: 'hurricane_severity_index', label: 'Hurricane Severity', type: 'line' },
        { key: 'evapotranspiration_rate', label: 'Evapotranspiration Rate', type: 'line' },
        { key: 'heat_index', label: 'Heat Index', type: 'line' },
        { key: 'visibility', label: 'Visibility', type: 'line' },
        { key: 'storm_surge', label: 'Storm Surge', type: 'line' },
        { key: 'water_level', label: 'Water Level', type: 'line' },
        { key: 'water_flow', label: 'Water Flow', type: 'line' },
        { key: 'battery', label: 'Battery', type: 'line_area' }
      ],

      // seriesMap: built chart points per sensor key
      // seriesMap[key] = [{t: 'MM-DD HH:mm', v: number|null, cat: object|null}, ...]
      seriesMap: {},

      // unitsMap: dynamic units extracted from category JSON (if available)
      unitsMap: {},

      // Cache placeholder (not used in this snippet, but kept for future optimizations)
      clientCache: {}
    }
  },

  computed: {
    // Reads localStorage client config string (kept as original behavior)
    client () {
      return localStorage.getItem('client') || '{}'
    },

    // Parses localStorage client config into object safely
    // Used for deciding which sensors are visible/enabled
    clientFlags () {
      try {
        const parsed = JSON.parse(this.client || '{}')
        return parsed && typeof parsed === 'object' ? parsed : {}
      } catch (e) {
        return {}
      }
    },

    // Filters master sensors list to only those enabled by client flags
    visibleSensors () {
      return this.sensors.filter(s => !!this.clientFlags[s.key])
    },

    // Human-readable label for the selected range (shown on each card footer)
    rangeLabel () {
      if (this.range === 'custom') {
        const f = this.customApplied.from
        const t = this.customApplied.to
        return (f && t) ? `${f} → ${t}` : 'Custom range'
      }
      const o = this.rangeOptions.find(x => x.value === this.range)
      return o ? o.label : 'Range'
    },

    // Filters incoming rows based on selected range window
    // Output is sorted and used by rebuildSeries()
    filteredRows () {
      const rows = Array.isArray(this.rows) ? this.rows : []
      const key = this.timeKey
      if (!rows.length) return []

      // Ensure rows have timestamps, then sort ascending time
      const sorted = rows
        .filter(r => r && r[key])
        .slice()
        .sort((a, b) => new Date(a[key]) - new Date(b[key]))

      // For predefined ranges, compute window from newest record
      if (this.range !== 'custom') {
        const newest = new Date(sorted[sorted.length - 1][key]).getTime()
        const windowMs =
          this.range === '24h' ? 24 * 3600e3
            : this.range === '7d' ? 7 * 24 * 3600e3
              : 30 * 24 * 3600e3

        const start = newest - windowMs
        return sorted.filter(r => new Date(r[key]).getTime() >= start)
      }

      // For custom range, include records between start-of-day and end-of-day
      if (this.customApplied.from && this.customApplied.to) {
        const start = new Date(this.customApplied.from + 'T00:00:00').getTime()
        const end = new Date(this.customApplied.to + 'T23:59:59').getTime()
        return sorted.filter(r => {
          const t = new Date(r[key]).getTime()
          return t >= start && t <= end
        })
      }

      // If custom selected but not applied yet, show all sorted
      return sorted
    }
  },

  watch: {
    // When API rows change, rebuild chart series
    rows: {
      deep: false,
      handler () {
        this.rebuildSeries()
      }
    },

    // When range changes:
    // - If not custom, clear applied custom dates and rebuild
    range () {
      if (this.range !== 'custom') {
        this.customApplied.from = null
        this.customApplied.to = null
        this.rebuildSeries()
      }
    },

    // Whenever the filtered dataset changes, rebuild chart series
    filteredRows () {
      this.rebuildSeries()
    },

    // When localStorage client config changes:
    // - Reset lazy visibility (so new cards can lazily mount)
    // - Rebuild series for the new visibleSensors set
    client () {
      this.visibleSensors.forEach(s => { this.visibleMap[s.key] = false })
      this.rebuildSeries()
    }
  },

  created () {
    // Initialize visibleMap with all sensor keys = false (lazy charts start hidden)
    const v = {}
    this.sensors.forEach(s => { v[s.key] = false })
    this.visibleMap = v

    // Build initial series from initial rows + default range
    this.rebuildSeries()
  },

  methods: {
    downloadChart (key, label = 'chart') {
      const refName = 'chart_' + key
      let ref = this.$refs[refName]

      // Vue2 + v-for => ref can be array
      if (Array.isArray(ref)) ref = ref[0]

      if (!ref) {
        this.$q.notify({ type: 'warning', message: 'Chart not mounted yet. Scroll it into view first.' })
        return
      }

      // Get native echarts instance across vue-echarts versions
      const ec =
        (typeof ref.getEchartsInstance === 'function' && ref.getEchartsInstance()) ||
        (ref.chart && (typeof ref.chart.getDataURL === 'function' ? ref.chart : null)) ||
        (typeof ref.getChart === 'function' && ref.getChart()) || // some wrappers
        ref._chart ||
        null

      if (!ec || typeof ec.getDataURL !== 'function') {
        console.error('Cannot resolve echarts instance from ref:', ref)
        this.$q.notify({ type: 'negative', message: 'ECharts instance not available.' })
        return
      }

      const dataUrl = ec.getDataURL({
        type: 'png',
        pixelRatio: 2,
        backgroundColor: 'transparent'
      })

      const safe = String(label || key).replace(/[^\w-]+/g, '_')
      const filename = `${safe}_${key}.png`

      const a = document.createElement('a')
      a.href = dataUrl
      a.download = filename
      a.click()
    },

    watermarkGraphic () {
      return [
        {
          type: 'image',
          style: {
            image: '/logo.png', // should be in /public/logo.png (same-origin)
            width: 140,
            height: 140,
            opacity: 0.12
          },
          left: 'center',
          top: 'middle',
          silent: true,
          z: 1
        }
      ]
    },

    // Intersection observer handler:
    // when a chart card becomes visible, enable v-chart rendering for that sensor key
    onIntersect (key, entry) {
      if (entry && entry.isIntersecting) {
        this.visibleMap[key] = true
      }
    },

    // Applies custom date range and rebuilds chart series
    applyCustomRange () {
      if (!this.customRange.from || !this.customRange.to) return

      // Prevent invalid date ranges
      if (this.customRange.from > this.customRange.to) {
        this.$q.notify({ type: 'warning', message: 'From date must be before To date' })
        return
      }

      // Copy selected dates into applied range
      this.customApplied.from = this.customRange.from
      this.customApplied.to = this.customRange.to

      // Recompute series based on the applied custom filter
      this.rebuildSeries()
    },

    // Rebuilds seriesMap and unitsMap from filtered rows
    // Used to feed ECharts with x labels + y values per sensor
    rebuildSeries () {
      const rows = this.filteredRows
      const seriesMap = {}
      const unitsMap = {}

      // Initialize arrays only for visible sensors (performance)
      this.visibleSensors.forEach(s => { seriesMap[s.key] = [] })

      for (const row of rows) {
        // x-axis label shown in chart (MM-DD HH:mm)
        const tLabel = this.formatTime(row[this.timeKey])

        // For each enabled sensor, push a point {t, v, cat}
        for (const s of this.visibleSensors) {
          const v = this.toNumberOrNull(row[s.key])

          // category JSON may be object or stringified JSON
          const cat = this.parseCategory(row[`${s.key}_category`])

          // If category carries a unit, store it once per sensor key
          if (cat && cat.unit && !unitsMap[s.key]) {
            unitsMap[s.key] = this.normalizeUnit(cat.unit)
          }

          seriesMap[s.key].push({ t: tLabel, v, cat })
        }
      }

      this.seriesMap = seriesMap
      this.unitsMap = unitsMap
    },

    // Parses category field to object (supports object or JSON string)
    parseCategory (value) {
      if (!value) return null
      if (typeof value === 'object') return value
      if (typeof value === 'string') {
        try { return JSON.parse(value) } catch (e) { return null }
      }
      return null
    },

    // Cleans up unit strings (fixes escaped slashes and bad characters)
    normalizeUnit (u) {
      return String(u).replace(/\\\//g, '/').replace(/Â/g, '').trim()
    },

    // Returns unit for sensor, preferring unitsMap (from API category), else fallback map
    unitFor (key) {
      if (this.unitsMap[key]) return this.unitsMap[key]
      const fallback = {
        soil_moisture: '%',
        soil_temperature: '°C',
        soil_electrical_conductivity: 'dS/m',
        air_temperature: '°C',
        air_humidity: '%',
        air_pressure: 'hPa',
        rain_gauge: 'mm',
        wind_speed: 'km/h',
        hurricane_severity_index: 'idx',
        evapotranspiration_rate: 'kg/m²/hr',
        heat_index: '°C',
        visibility: 'km',
        storm_surge: 'm',
        water_level: 'm',
        water_flow: 'm³/s',
        battery: '%'
      }
      return fallback[key] || ''
    },

    // Finds most recent non-null sensor value (used for badge display)
    latestValue (key) {
      const arr = this.seriesMap[key] || []
      for (let i = arr.length - 1; i >= 0; i--) {
        if (arr[i].v !== null && arr[i].v !== undefined) return arr[i].v
      }
      return null
    },

    // Finds most recent category name (used for "Category:" line)
    latestCategoryName (key) {
      const arr = this.seriesMap[key] || []
      for (let i = arr.length - 1; i >= 0; i--) {
        const cat = arr[i].cat
        if (cat && cat.name) return cat.name
      }
      return null
    },

    // Formats value consistently for UI (2 decimals for numbers)
    formatValue (v) {
      if (v === null || v === undefined) return '-'
      if (typeof v === 'number') return v.toFixed(2)
      return String(v)
    },

    // Converts incoming row value to number, or null if invalid
    toNumberOrNull (v) {
      if (v === null || v === undefined || v === '') return null
      const n = Number(v)
      return Number.isFinite(n) ? n : null
    },

    // Builds ECharts option for a given sensor card
    // Used by v-chart :option binding
    chartOption (sensor) {
      const data = (this.seriesMap[sensor.key] || [])
      const x = data.map(d => d.t) // x-axis labels
      const y = data.map(d => d.v) // y-axis values
      const BRAND_COLOR = '#1f55d9' // your requested brand color

      // Base option shared by all chart types
      const base = {
        animation: !!this.animate,
        silent: true, // disables interaction that can be expensive when many charts exist
        grid: { left: 40, right: 14, top: 16, bottom: 30 },
        graphic: this.watermarkGraphic(),
        // Tooltip shows time, value+unit, and category name
        tooltip: {
          trigger: 'axis',
          formatter: (params) => {
            const p = params && params[0]
            if (!p) return ''
            const point = data[p.dataIndex]
            const val = point ? point.v : null
            const unit = this.unitFor(sensor.key)
            const catName = point && point.cat && point.cat.name ? point.cat.name : '—'
            return [
              `<div><b>${sensor.label}</b></div>`,
              `<div>${p.axisValue}</div>`,
              `<div>Value: <b>${this.formatValue(val)}</b> ${unit}</div>`,
              `<div>Category: <b>${catName}</b></div>`
            ].join('')
          }
        },

        // X axis is category labels (formatted timestamps)
        xAxis: {
          type: 'category',
          data: x,
          boundaryGap: sensor.type === 'bar', // bars need gap, lines usually don't
          axisLabel: { hideOverlap: true }
        },

        // Y axis is numeric value
        yAxis: { type: 'value' },

        // Filled per sensor type below
        series: []
      }

      // BAR chart used for rain gauge
      if (sensor.type === 'bar') {
        base.series = [{
          type: 'bar',
          z: 5,
          data: y,
          large: true, // helps performance for big datasets
          itemStyle: { color: BRAND_COLOR }
        }]
        return base
      }

      // LINE + AREA chart used for battery
      if (sensor.type === 'line_area') {
        base.series = [{
          type: 'line',
          z: 5,
          smooth: true,
          showSymbol: false,
          data: y,
          lineStyle: { color: BRAND_COLOR, width: 2 },
          itemStyle: { color: BRAND_COLOR },
          areaStyle: { color: BRAND_COLOR, opacity: 0.15 }
        }]
        return base
      }

      // DEFAULT LINE chart for most sensors
      base.series = [{
        type: 'line',
        smooth: true,
        showSymbol: false,
        data: y,
        lineStyle: { color: BRAND_COLOR, width: 2 },
        itemStyle: { color: BRAND_COLOR }
      }]
      return base
    },

    // Formats ISO datetime into short label for chart axis
    // Example: "2025-12-22T01:30:00Z" -> "12-22 09:30" (local time)
    formatTime (iso) {
      const d = new Date(iso)
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const dd = String(d.getDate()).padStart(2, '0')
      const hh = String(d.getHours()).padStart(2, '0')
      const mi = String(d.getMinutes()).padStart(2, '0')
      return `${mm}-${dd} ${hh}:${mi}`
    }
  }
}
</script>

<style scoped>
/* Chart wrapper sets a fixed height so cards stay consistent even before chart mounts */
.chart-wrap {
  height: 220px;
  width: 100%;
}
.watermark {
  position: relative;
}

.watermark::before {
  content: "";
  position: absolute;
  inset: 0;
  background: url('/logo.png') center / 150px no-repeat;
  opacity: 0.05;
  pointer-events: none;
}
</style>
