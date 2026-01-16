<!--
  - Fetches *shelter/evac-related* locations in the Philippines from OpenStreetMap data via the **ohsome API**
    (it queries OSM elements and returns *centroid points* so everything becomes a lat/lng).
  - Splits the Philippines bounding box into an N×N grid (3×3 / 4×4 / 5×5) to avoid huge requests/timeouts.
  - Merges results from all tiles and removes duplicates using a Map().
  - Provides:
    Search by name
    Copy lat,lng button per result
    Progress bar + status while fetching
    Cancel button to stop requests mid-way (axios cancel token)
-->

<template>
  <div class="q-pa-md">
    <!-- TOP CONTROLS
      Used for:
      - Searching results by name (client-side filter)
      - Choosing how many grid tiles to split PH into (tradeoff: speed vs completeness)
      - Triggering fetch + cancel
    -->
    <div class="row q-col-gutter-sm items-center">
      <div class="col-12 col-md">
        <!-- Search input: filters by "name" (computed: filtered) -->
        <q-input v-model="search" dense outlined debounce="250" clearable label="Search by name" />
      </div>

      <div class="col-12 col-md-auto">
        <!-- Grid selector: 3x3 faster, 4x4 recommended, 5x5 safer (less chance of timeout per tile) -->
        <q-select
          v-model="grid"
          dense outlined
          :options="gridOptions"
          option-label="label"
          option-value="value"
          emit-value map-options
          label="Grid"
          style="min-width: 150px"
          :disable="loading"
        />
      </div>

      <div class="col-12 col-md-auto">
        <!-- Fetch button: calls ohsome for all tiles -->
        <q-btn
          color="primary"
          :loading="loading"
          :disable="loading"
          icon="download"
          label="Fetch (ohsome)"
          @click="fetchOhsomePH()"
        />
      </div>

      <div class="col-12 col-md-auto">
        <!-- Cancel button: aborts current axios request chain -->
        <q-btn flat color="negative" icon="stop" :disable="!loading" label="Cancel" @click="cancel()" />
      </div>
    </div>

    <!-- ERROR BANNER
      Used to show errors (network, timeout, API issues, etc.)
    -->
    <q-banner v-if="error" class="q-mt-md bg-red-2 text-red-10">
      {{ error }}
    </q-banner>

    <q-card class="q-mt-md">
      <!-- CARD HEADER: title + count -->
      <q-card-section class="row items-center">
        <div class="text-h6">Shelter / Evac-related Points (OSM via ohsome)</div>
        <q-space />
        <div class="text-caption text-grey-7">
          <!-- filtered = items filtered by search -->
          {{ filtered.length }} / {{ items.length }}
        </div>
      </q-card-section>

      <q-separator />

      <!-- LOADING STATE: progress + status -->
      <q-card-section v-if="loading">
        <q-linear-progress :value="progress" />
        <div class="text-caption text-grey-7 q-mt-xs">{{ status }}</div>
      </q-card-section>

      <!-- RESULTS LIST -->
      <q-card-section v-else>
        <q-list v-if="filtered.length" bordered separator>
          <q-item v-for="r in filtered" :key="r.id">
            <q-item-section>
              <q-item-label class="text-weight-medium">{{ r.name || '(No name)' }}</q-item-label>
              <q-item-label caption>Lat: {{ r.lat }} • Lng: {{ r.lng }}</q-item-label>
            </q-item-section>

            <!-- Copy helper -->
            <q-item-section side>
              <q-btn flat dense icon="content_copy" @click="copyLatLng(r)">
                <q-tooltip>Copy lat,lng</q-tooltip>
              </q-btn>
            </q-item-section>
          </q-item>
        </q-list>

        <div v-else class="text-grey-7">No results.</div>
      </q-card-section>
    </q-card>

    <!-- Attribution for OSM data usage -->
    <div class="text-caption text-grey-7 q-mt-sm">
      Data © OpenStreetMap contributors (ODbL). Extracted via ohsome API.
    </div>
  </div>
</template>

<script>
import axios from 'axios'

export default {
  name: 'CentersPage',

  data () {
    return {
      // True while fetching tile requests
      loading: false,

      // Holds a user-friendly error message
      error: '',

      // Raw combined results from all tiles (deduped)
      items: [],

      // Search text (client-side filter)
      search: '',

      // Grid size to split PH bbox into N×N tiles
      grid: 4,

      // UI options for grid size
      gridOptions: [
        { label: '3 × 3 (faster)', value: 3 },
        { label: '4 × 4 (recommended)', value: 4 },
        { label: '5 × 5 (safer)', value: 5 }
      ],

      // Progress bar value 0..1
      progress: 0,

      // Status string shown while loading
      status: '',

      // Axios cancel token source (used to cancel long tile runs)
      cancelSource: null
    }
  },

  computed: {
    // Returns items filtered by name search
    filtered () {
      const q = (this.search || '').trim().toLowerCase()
      if (!q) return this.items
      return this.items.filter(x => (x.name || '').toLowerCase().includes(q))
    }
  },

  methods: {
    // Cancels the in-flight axios request chain
    cancel () {
      if (this.cancelSource) this.cancelSource.cancel('Cancelled')
    },

    // Copies "lat,lng" to clipboard for use in Mapbox/Google Maps/etc.
    copyLatLng (r) {
      const text = `${r.lat},${r.lng}`
      this.$q.copyToClipboard(text)
      this.$q.notify({ type: 'positive', message: 'Copied: ' + text })
    },

    // Approximate Philippines bounding box (south/west/north/east)
    // Used as the area we query tile-by-tile.
    phBbox () {
      return { south: 4.3, west: 116.9, north: 21.3, east: 126.6 }
    },

    // Splits bbox into N×N tiles
    // Used to reduce request size and avoid timeouts or huge responses.
    makeTiles (bbox, n) {
      const tiles = []
      const latStep = (bbox.north - bbox.south) / n
      const lngStep = (bbox.east - bbox.west) / n
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          tiles.push({
            west: bbox.west + c * lngStep,
            south: bbox.south + r * latStep,
            east: bbox.west + (c + 1) * lngStep,
            north: bbox.south + (r + 1) * latStep
          })
        }
      }
      return tiles
    },

    // ohsome expects bbox format: minLon,minLat,maxLon,maxLat
    tileToBboxesParam (t) {
      return `${t.west},${t.south},${t.east},${t.north}`
    },

    // Fetches centroid points for a single tile bbox at a given time.
    // "centroid" endpoint ensures polygon/relations still return a point (lon/lat).
    async fetchOhsomeTile (tileBbox, timeIso) {
      const url = 'https://api.ohsome.org/v1/elements/centroid'

      // OSM tag filter: tries to capture shelters/evac-like mapped features
      const filter =
        '(amenity=shelter or emergency=shelter or social_facility=shelter)'

      // Form-urlencoded POST parameters expected by ohsome
      const form = new URLSearchParams()
      form.append('bboxes', tileBbox)
      form.append('time', timeIso)
      form.append('filter', filter)

      const res = await axios.post(url, form, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },

        // Enables cancel() to abort requests mid-way
        cancelToken: this.cancelSource.token,

        // Hard timeout per tile request
        timeout: 60000
      })

      return res.data
    },

    // Normalizes a GeoJSON Feature into your app's list item format:
    // {id, name, lat, lng, tags}
    normalizeFeature (f) {
      const props = f.properties || {}
      const tags = props.tags || props
      const name = tags.name || tags['name:en'] || ''

      // Centroid geometry should be Point: [lon, lat]
      const coords = f.geometry && f.geometry.coordinates
      if (!coords || coords.length < 2) return null

      const lng = coords[0]
      const lat = coords[1]

      // Build stable id (osmType/osmId) for dedupe across tiles
      const osmType = props['@osmType'] || props.osmType || 'unknown'
      const osmId = props['@osmId'] || props.osmId || props.id || `${lng},${lat}`

      return {
        id: `${osmType}/${osmId}`,
        name,
        lat,
        lng,
        tags: tags || {}
      }
    },

    // Main action: fetch all tiles for PH and merge into a single deduped list
    async fetchOhsomePH () {
      this.error = ''
      this.loading = true
      this.items = []
      this.progress = 0
      this.status = 'Starting…'

      // Create cancel token for this run
      this.cancelSource = axios.CancelToken.source()

      try {
        const bbox = this.phBbox()
        const tiles = this.makeTiles(bbox, this.grid)

        // ohsome needs a time parameter; using "today at 00:00 UTC"
        const today = new Date()
        const timeIso = new Date(Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          today.getUTCDate(),
          0, 0, 0
        )).toISOString()

        // Map used to dedupe by unique id
        const map = new Map()

        // Sequential fetching keeps it simpler + avoids overwhelming the API
        for (let i = 0; i < tiles.length; i++) {
          const tileBbox = this.tileToBboxesParam(tiles[i])
          this.status = `Tile ${i + 1}/${tiles.length}…`

          const data = await this.fetchOhsomeTile(tileBbox, timeIso)

          // Extract GeoJSON features and normalize them
          const features = (data && data.features) ? data.features : []
          features
            .map(this.normalizeFeature)
            .filter(Boolean)
            .forEach(r => map.set(r.id, r))

          // Update progress UI
          this.progress = (i + 1) / tiles.length
          this.status = `Tile ${i + 1}/${tiles.length} • ${map.size} items`
        }

        // Convert Map back to array for display
        this.items = Array.from(map.values())
        this.status = `Done • ${this.items.length} items`
        this.progress = 1
      } catch (e) {
        // If user cancelled, show cancelled message; else show error message
        if (axios.isCancel && axios.isCancel(e)) {
          this.error = 'Cancelled.'
        } else {
          this.error = (e && e.message) ? e.message : 'Failed.'
        }
      } finally {
        // Cleanup loading state and cancel token
        this.loading = false
        this.cancelSource = null
      }
    }
  }
}
</script>
