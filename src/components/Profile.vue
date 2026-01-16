<template>
  <!-- PRELOADER: shown while user profile data is being fetched from API -->
  <div class="text-center" v-if="preload">
    <q-spinner-hourglass
      color="secondary"
      size="3em"
    />
    <div class="q-pt-sm">Please wait...</div>
  </div>

  <!-- MAIN CONTENT: rendered after preload is false -->
  <div v-else>
    <!-- USER PROFILE SECTION (only renders if profile exists) -->
    <div class="row" v-if="profile">

      <!-- USER INFORMATION CARD -->
      <div class="col-12">
        <q-card class="shadow-0">
          <!-- Card header -->
          <q-card-section class="bg-grey-2">
            <q-item-label>User Information</q-item-label>
          </q-card-section>

          <!-- User name -->
          <q-card-section>
            <q-item-label>Name:</q-item-label>
            <q-item-label caption class="text-weight-medium text-dark">
              {{ profile.name }}
            </q-item-label>
          </q-card-section>

          <q-separator inset />

          <!-- User email -->
          <q-card-section>
            <q-item-label>Email:</q-item-label>
            <q-item-label caption class="text-weight-medium text-dark">
              {{ profile.email }}
            </q-item-label>
          </q-card-section>

          <q-separator inset />

          <!-- User role -->
          <q-card-section>
            <q-item-label>Role:</q-item-label>
            <q-item-label caption class="text-weight-medium text-dark">
              {{ profile.role }}
            </q-item-label>
          </q-card-section>
        </q-card>
      </div>

      <!-- CHANGE PASSWORD CARD -->
      <div class="col-12 q-px-md q-pb-md">
        <q-card square bordered class="shadow-0">
          <!-- Card header -->
          <q-card-section class="bg-grey-2">
            <q-item-label>Change Password</q-item-label>
          </q-card-section>

          <!-- New password input -->
          <q-card-section>
            <q-input
              type="password"
              dense
              square
              label="New Password"
              v-model="form.password"
            />
            <!-- Validation error for password -->
            <span class="text-red text-caption" v-if="errors && errors.password">
              {{ errors.password[0] }}
            </span>
          </q-card-section>

          <!-- Confirm password input -->
          <q-card-section class="q-pt-none">
            <q-input
              type="password"
              dense
              square
              label="Confirm Password"
              v-model="form.password_confirmation"
            />
            <!-- Validation error for password confirmation -->
            <span
              class="text-red text-caption"
              v-if="errors && errors.password_confirmation"
            >
              {{ errors.password_confirmation[0] }}
            </span>
          </q-card-section>

          <!-- Submit button -->
          <q-card-section class="q-pt-none text-right">
            <q-btn
              label="Change Password"
              color="dark"
              @click="changePassword()"
              :disable="submitted"
            />
          </q-card-section>
        </q-card>
      </div>

    </div>
  </div>
</template>

<script>
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'ProfilePage',

  data () {
    return {
      // Controls the loading spinner visibility
      preload: true,

      // Stores authenticated user profile data
      profile: null,

      // Form data for password change
      form: {
        password: null,
        password_confirmation: null
      },

      // Prevents multiple form submissions
      submitted: false,

      // Holds backend validation errors
      errors: []
    }
  },

  // Lifecycle hook: runs when component is created
  created () {
    this.getAuthUser()
  },

  methods: {
    /**
     * Fetch authenticated user details
     * Used to display profile information
     */
    getAuthUser () {
      this.$api.get('/user', {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      }).then(response => {
        this.profile = response.data
        this.preload = false
      })
    },

    /**
     * Submit password change request to backend
     * Handles validation errors and success notification
     */
    changePassword () {
      this.errors = []
      this.submitted = true

      this.$api.post('/app/change-password', {
        password: this.form.password,
        password_confirmation: this.form.password_confirmation
      }, {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      })
        .then(() => {
          this.submitted = false
          this.$q.notify({
            progress: true,
            type: 'positive',
            message: 'Success',
            icon: 'check'
          })
        })
        .catch(error => {
          // Handle Laravel validation errors (HTTP 422)
          if (error.response && error.response.status === 422) {
            this.errors = error.response.data.errors
          }
          this.submitted = false
        })
    }
  }
})
</script>
