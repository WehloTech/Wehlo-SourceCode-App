<template>
  <!--
    router-view is the placeholder where Vue Router
    dynamically renders the matched page/component
    based on the current route
  -->
  <router-view />
</template>

<script>
import { defineComponent } from 'vue'

export default defineComponent({
  // Root component name of the application
  name: 'App',
  /*
    created() lifecycle hook
    ------------------------
    This runs once when the App component is created.
    We use it to globally register Axios response interceptors.
  */
  created: function () {
    /*
      Axios Response Interceptor
      --------------------------
      This interceptor listens to ALL API responses.
      It allows us to:
      - Catch HTTP errors globally
      - Handle authentication/session issues in one place
      - Avoid repeating error-handling logic in every API call
    */
    this.$api.interceptors.response.use(

      /*
        SUCCESS RESPONSE HANDLER
        ------------------------
        If the API request is successful,
        simply return the response as-is.
      */
      response => {
        return response
      },

      /*
        ERROR RESPONSE HANDLER
        ----------------------
        This block handles HTTP errors based on status codes.
      */
      error => {
        /*
          401 - Unauthorized
          ------------------
          Triggered when:
          - Token is missing
          - Token is expired
          - User session is invalid

          Action:
          - Remove stored auth token
          - Notify the user
          - Redirect to login page
        */
        if (error.response.status === 401) {
          localStorage.removeItem('token')
          this.$q.notify({
            type: 'negative',
            message: '401 (Unauthorized)'
          })
          this.$router.push('/')
        /*
          500 - Internal Server Error
          --------------------------
          Triggered when:
          - Backend crashes
          - Server logic fails
          - Unexpected backend issue

          Action:
          - Clear auth token (force re-login)
          - Show error notification
          - Redirect to login page
        */
        } else if (error.response.status === 500) {
          localStorage.removeItem('token')
          this.$q.notify({
            type: 'negative',
            message: '500 (Internal Server Error)'
          })
          this.$router.push('/')
        /*
          404 - Not Found
          ---------------
          Triggered when:
          - API endpoint does not exist
          - Page route is invalid

          Action:
          - Clear auth token
          - Notify the user
          - Redirect to custom 404 page
        */
        } else if (error.response.status === 404) {
          localStorage.removeItem('token')
          this.$q.notify({
            type: 'negative',
            message: '404 (Page Not Found)'
          })
          this.$router.push('/404')
        /*
          OTHER ERRORS
          ------------
          For all other HTTP errors (403, 422, 409, etc.),
          pass the error back so it can be handled
          by the calling component if needed.
        */
        } else {
          return Promise.reject(error)
        }
      }
    )
  }
})
</script>
