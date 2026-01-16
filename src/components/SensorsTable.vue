<!--
  - Displays a sensor readings table (QTable) for a device.
  - Lets the user filter readings by a date range (QDate popup).
  - Shows only the sensor columns enabled in localStorage.client (per-client feature flags).
  - Allows exporting the currently displayed (date-filtered) rows to CSV.
-->

<template>
  <div v-if="rows">
    <q-table
      separator="cell"
      square
      :filter="filter"
      :dense="true"
      :rows="filterByDate"
      :columns="visibleColumns"
      row-key="date"
      v-model:pagination="pagination"
      class="shadow-0"
      bordered
    >
      <!-- TOP-LEFT: shows active date range when a range is selected -->
      <template v-slot:top-left v-if="range.from && range.to">
        Date: {{ range.from }} - {{ range.to }}
      </template>

      <!-- TOP-RIGHT: table actions (clear range, open date picker, export csv) -->
      <template v-slot:top-right>
        <!-- Clear date filter (resets range to null) -->
        <q-btn
          color="dark"
          label="Clear"
          class="q-mr-sm"
          @click="range.from = null, range.to = null"
          v-if="range.from && range.to"
        />

        <!-- Date range filter button (opens QDate popup in range mode) -->
        <q-btn icon="event" color="dark" label="Filter" class="q-mr-sm">
          <q-popup-proxy @before-show="updateProxy" cover transition-show="scale" transition-hide="scale">
            <q-date v-model="range" range>
              <div class="row items-center justify-end q-gutter-sm">
                <q-btn label="Cancel" color="primary" flat v-close-popup />
                <q-btn label="OK" color="primary" flat v-close-popup />
              </div>
            </q-date>
          </q-popup-proxy>
        </q-btn>

        <!-- Export table to CSV (exports current visibleColumns + filterByDate rows) -->
        <q-btn
          color="dark"
          icon-right="archive"
          label="Export to csv"
          no-caps
          @click="exportTable"
        />
      </template>
    </q-table>
  </div>
</template>

<script>
import { exportFile, date } from 'quasar'
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'DeviceSensors',

  // rows: array of readings from API (each has created_at + sensor keys)
  props: ['rows'],

  data () {
    return {
      preload: true, // (not used in template currently) would be used for loading state if needed

      // Date range model used by QDate range picker: { from: 'YYYY/MM/DD', to: 'YYYY/MM/DD' } (Quasar format)
      range: [],

      device: null, // (not used here) could hold device info if you load it in future

      // ALL columns supported by the table (we later filter this to visibleColumns)
      columns: [
        {
          // Timestamp column (always shown)
          name: 'created_at',
          label: 'DATE & TIME',
          field: row => row.created_at, // extracts cell value from row
          format: v => date.formatDate(v, 'MMM DD, YYYY - h:mm a'), // display formatting
          align: 'left',
          sortable: true
        },

        // SENSOR COLUMNS (shown/hidden depending on localStorage.client flags)
        { name: 'soil_moisture', label: 'soil_moisture', field: row => row.soil_moisture, align: 'left', sortable: true },
        { name: 'soil_temperature', label: 'soil_temperature', field: row => row.soil_temperature, align: 'left', sortable: true },
        { name: 'soil_electrical_conductivity', label: 'soil_electrical_conductivity', field: row => row.soil_electrical_conductivity, align: 'left', sortable: true },
        { name: 'air_temperature', label: 'air_temperature', field: row => row.air_temperature, align: 'left', sortable: true },
        { name: 'air_humidity', label: 'air_humidity', field: row => row.air_humidity, align: 'left', sortable: true },
        { name: 'air_pressure', label: 'air_pressure', field: row => row.air_pressure, align: 'left', sortable: true },
        { name: 'rain_gauge', label: 'rain_gauge', field: row => row.rain_gauge, align: 'left', sortable: true },
        { name: 'wind_speed', label: 'wind_speed', field: row => row.wind_speed, align: 'left', sortable: true },
        { name: 'hurricane_severity_index', label: 'hurricane_severity_index', field: row => row.hurricane_severity_index, align: 'left', sortable: true },
        { name: 'evapotranspiration_rate', label: 'evapotranspiration_rate', field: row => row.evapotranspiration_rate, align: 'left', sortable: true },
        { name: 'heat_index', label: 'heat_index', field: row => row.heat_index, align: 'left', sortable: true },
        { name: 'visibility', label: 'visibility', field: row => row.visibility, align: 'left', sortable: true },
        { name: 'storm_surge', label: 'storm_surge', field: row => row.storm_surge, align: 'left', sortable: true },
        { name: 'water_level', label: 'water_level', field: row => row.water_level, align: 'left', sortable: true },
        { name: 'water_flow', label: 'water_flow', field: row => row.water_flow, align: 'left', sortable: true },
        { name: 'battery', label: 'battery', field: row => row.battery, align: 'left', sortable: true }
      ],

      // QTable filter binding (not used unless you add a search input)
      filter: null,

      // QTable pagination settings
      pagination: {
        rowsPerPage: 10
      },

      reading: null // (not used here) could be used for selected row details later
    }
  },

  methods: {
    // Wrap a CSV cell value with quotes and escape quotes (for CSV export safety)
    wrapCsvValue (val, formatFn, row) {
      let formatted = formatFn !== void 0
        ? formatFn(val, row)
        : val

      formatted = formatted === void 0 || formatted === null
        ? ''
        : String(formatted)

      // Escape double quotes for CSV
      formatted = formatted.split('"').join('""')

      return `"${formatted}"`
    },

    // Export currently visible columns and filtered rows to CSV file
    exportTable () {
      // Header row = column labels
      const content = [this.columns.map(col => this.wrapCsvValue(col.label))].concat(
        // Data rows = map each row into CSV line
        this.filterByDate.map(row => this.columns.map(col => this.wrapCsvValue(
          typeof col.field === 'function'
            ? col.field(row) // use field extractor
            : row[col.field === void 0 ? col.name : col.field],
          col.format, // apply column formatter if any
          row
        )).join(','))
      ).join('\r\n')

      // Trigger browser download using Quasar helper
      const status = exportFile(
        'export-sensors-data.csv',
        content,
        'text/csv'
      )

      // Notify user if browser blocked download
      if (status !== true) {
        this.$q.notify({
          message: 'Browser denied file download...',
          color: 'negative',
          icon: 'warning'
        })
      }
    },

    // Utility: converts sensor key "soil_moisture" -> "SOIL MOISTURE"
    reformatLabel (param) {
      return param.replaceAll('_', ' ').toUpperCase()
    },

    // Utility: formats datetime to readable string
    reformatDataAndTime (param) {
      return date.formatDate(param, 'MMMM DD, YYYY - h:mm a')
    }
  },

  computed: {
    // Reads client config from localStorage (expected JSON string like {"soil_moisture":true,...})
    client () {
      return localStorage.getItem('client')
    },

    // Filters the columns list to only those enabled by client config
    // Always includes created_at column.
    visibleColumns () {
      return this.columns.filter(v => {
        if (v.name === 'created_at') return true

        // Each "if" checks localStorage flags to show/hide per sensor
        if (JSON.parse(this.client).soil_moisture && v.name === 'soil_moisture') return true
        if (JSON.parse(this.client).soil_temperature && v.name === 'soil_temperature') return true
        if (JSON.parse(this.client).soil_electrical_conductivity && v.name === 'soil_electrical_conductivity') return true
        if (JSON.parse(this.client).air_temperature && v.name === 'air_temperature') return true
        if (JSON.parse(this.client).air_humidity && v.name === 'air_humidity') return true
        if (JSON.parse(this.client).air_pressure && v.name === 'air_pressure') return true
        if (JSON.parse(this.client).rain_gauge && v.name === 'rain_gauge') return true
        if (JSON.parse(this.client).wind_speed && v.name === 'wind_speed') return true
        if (JSON.parse(this.client).hurricane_severity_index && v.name === 'hurricane_severity_index') return true
        if (JSON.parse(this.client).evapotranspiration_rate && v.name === 'evapotranspiration_rate') return true
        if (JSON.parse(this.client).heat_index && v.name === 'heat_index') return true
        if (JSON.parse(this.client).visibility && v.name === 'visibility') return true
        if (JSON.parse(this.client).storm_surge && v.name === 'storm_surge') return true
        if (JSON.parse(this.client).water_level && v.name === 'water_level') return true
        if (JSON.parse(this.client).water_flow && v.name === 'water_flow') return true
        if (JSON.parse(this.client).battery && v.name === 'battery') return true

        return false
      })
    },

    // Filters table rows by selected date range (inclusive)
    // If no range, returns all rows.
    filterByDate () {
      if (!this.range.from && !this.range.to) return this.rows

      const from = this.range.from
      const to = this.range.to

      // Create inclusive range for the day: 00:00:00 to 23:59:59
      const fromDate = new Date(from + ' 00:00:00')
      const toDate = new Date(to + ' 23:59:59')

      return this.rows.filter(item => {
        const created = new Date(item.created_at)
        return created >= fromDate && created <= toDate
      })
    }
  }
})
</script>
