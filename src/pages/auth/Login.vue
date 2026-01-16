<template>
  <!--
    q-page acts as the main container for the page.
    It uses flex utilities to center the login form
    both vertically and horizontally.
  -->
  <q-page class="row justify-center items-center bg-grey-3">

    <!--
      q-form handles form submission and validation.
      @submit triggers the onLogin() method.
    -->
    <q-form @submit="onLogin()" class="full-width">
      <div class="row">
        <div class="q-mx-auto col-lg-3 col-md-6 col-sm-12 col-12">

          <!--
            q-card contains the login UI
          -->
          <q-card class="q-pa-md">

            <!-- Logo Section -->
            <q-card-section class="text-center q-py-none">
              <img src="/logo.png" alt="System Logo" width="250px">
            </q-card-section>

            <!-- Input Fields Section -->
            <q-card-section>

              <!-- Email Input -->
              <q-input
                color="dark"
                square
                dense
                v-model="email"
                label="Email"
                type="email"
                autofocus
              >
                <template v-slot:prepend>
                  <q-icon name="email" />
                </template>
              </q-input>

              <!-- Email Validation Error -->
              <span
                class="text-caption text-red"
                v-if="errors.data.email && errors.show"
              >
                {{ errors.data.email[0] }}
              </span>

              <!-- Password Input -->
              <q-input
                color="dark"
                square
                dense
                class="q-mt-md"
                v-model="password"
                :type="visibility ? 'text' : 'password'"
                label="Password"
              >
                <template v-slot:prepend>
                  <q-icon name="lock" />
                </template>

                <!-- Toggle Password Visibility -->
                <template v-slot:append>
                  <q-icon
                    :name="visibility ? 'visibility' : 'visibility_off'"
                    size="xs"
                    @click="visibility = !visibility"
                  />
                </template>
              </q-input>

              <!-- Password Validation Error -->
              <span
                class="text-caption text-red"
                v-if="errors.data.password && errors.show"
              >
                {{ errors.data.password[0] }}
              </span>

            </q-card-section>

            <!-- Submit Button / Loading Indicator -->
            <q-card-section class="text-center">

              <!-- Spinner shown while login request is processing -->
              <q-spinner-facebook
                color="primary"
                size="2.25em"
                v-if="submitted"
              />

              <!-- Login button -->
              <q-btn
                type="submit"
                color="dark"
                size="md"
                label="Log In"
                square
                no-caps
                class="full-width"
                v-else
              />
            </q-card-section>

          </q-card>
        </div>
      </div>
    </q-form>
  </q-page>
</template>

<script>
import { defineComponent } from 'vue'

export default defineComponent({
  // Component name for debugging and routing
  name: 'AuthLogin',

  /*
    Reactive component state
    ------------------------
    Holds form values, UI states, and validation errors
  */
  data () {
    return {
      email: '', // User email input
      password: '', // User password input
      visibility: false, // Toggle password visibility

      // Validation error handling
      errors: {
        show: false, // Controls error display
        data: {
          email: null,
          password: null
        }
      },

      // Loading indicator for form submission
      submitted: false
    }
  },

  methods: {
    /*
      Login Handler
      -------------
      - Sends credentials to backend API
      - Stores auth token on success
      - Redirects to dashboard
      - Displays validation errors on failure
    */
    onLogin () {
      this.submitted = true

      this.$api.post('/app/login', {
        portal: 'System', // Identifies login source (multi-portal support)
        email: this.email,
        password: this.password
      })
        .then(response => {
          // Store authentication token
          localStorage.setItem('token', response.data)

          // Redirect to dashboard after successful login
          this.$router.push('/dashboard')

          this.submitted = false
        })
        .catch(error => {
          /*
            422 - Validation Error
            ---------------------
            Occurs when:
            - Email is invalid
            - Password is incorrect or missing
          */
          if (error.response.status === 422) {
            this.errors.data = error.response.data.errors
            this.errors.show = true
          }

          this.submitted = false
        })
    }
  }
})
</script>
