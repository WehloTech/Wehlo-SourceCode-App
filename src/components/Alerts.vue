<template>
  <div class="text-center q-mt-lg" v-if="preload">
    <q-spinner-hourglass
      color="secondary"
      size="3em"
    />
    <div class="q-pt-sm">Please wait...</div>
  </div>
  <div v-else>
    <!-- Render one alert row per notification returned from the API -->
    <div v-for="(row, index) in rows" :key="index">

      <!-- Clickable row (you can later add @click to navigate to details) -->
      <q-item clickable>
        <!-- Left side: category icon -->
        <q-item-section side>
          <!-- Builds the icon URL like /category/<filename> -->
          <img :src="'/category/' + row.sensor_category.img" width="25px" />
        </q-item-section>

        <!-- Main content: device + sensor reading -->
        <q-item-section>
          <!-- Device name (e.g., "Living Room Sensor") -->
          <q-item-label caption class="text-weight-medium">
            {{ row.device.name }}
          </q-item-label>

          <!-- Sensor category name + reading/result -->
          <q-item-label caption class="text-weight-medium">
            {{ row.sensor_category.name }}:
            <span class="text-weight-bold text-dark">{{ row.result }}</span>
          </q-item-label>
        </q-item-section>

        <!-- Right side: timestamp (date + time) -->
        <q-item-section side>
          <q-item-label caption>{{ reformatDate(row.created_at) }}</q-item-label>
          <q-item-label caption>{{ reformatTime(row.created_at) }}</q-item-label>
        </q-item-section>
      </q-item>
    </div>
  </div>
</template>

<script>
import { defineComponent } from 'vue'
import { date } from 'quasar'

export default defineComponent({
  name: 'AlertsPage',

  data () {
    return {
      // Used to control loading state (not currently shown in the template)
      preload: true,

      // Array of notifications returned by GET /app/notifications
      rows: []
    }
  },

  created () {
    // Fetch notifications as soon as the component is created
    this.index()
  },

  methods: {
    // Formats a timestamp into a readable date (e.g., "January 05, 2025")
    reformatDate (param) {
      return date.formatDate(param, 'MMMM DD, YYYY')
    },

    // Formats a timestamp into a readable time (e.g., "3:42 pm")
    reformatTime (param) {
      return date.formatDate(param, 'h:mm a')
    },

    // Loads notifications from the API and updates `rows`
    index () {
      // Reads the auth token from localStorage and sends it as a Bearer token
      this.$api.get('/app/notifications', {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      }).then(response => {
        // Store the API response in the table/list data source
        this.rows = response.data

        // Mark loading as finished
        this.preload = false
      })
    }
  }
})
</script>
