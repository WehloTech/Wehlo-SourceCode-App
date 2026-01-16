<!--
  - Manages the list of SMS recipient mobile numbers linked to a specific device (via device UUID).
  - Shows a table of saved mobile numbers (from your backend /cms/mobile-numbers?uuid=...).
  - Lets the user ADD a new mobile number (Create → Store).
  - Lets the user EDIT an existing mobile number (Edit → Update).
  - Uses a dialog form for create/update, with validation error display and submit loading state.
  - Uses Bearer token from localStorage for API authentication.
-->

<template>
  <div>
    <q-card>
      <!-- HEADER ROW
        Used for:
        - Page title ("SMS")
        - Action button to open the Create dialog
      -->
      <q-card-section class="row q-pa-sm">
        <div class="col-lg-9 col-md-8 col-sm-7 col-12 self-center q-pa-sm">
          <q-item-label class="text-weight-bold">SMS</q-item-label>
        </div>

        <div class="col-lg-3 col-md-4 col-sm-5 col-12 text-right self-center q-pa-sm">
          <!-- Opens dialog to add a new mobile number -->
          <q-btn icon="add" color="green" label="Add Mobile No." class="full-width" @click="create()" />
        </div>
      </q-card-section>

      <!-- LOADING STATE
        Used when list is still being fetched from the API.
      -->
      <q-card-section class="text-center" v-if="preload">
        <q-spinner-hourglass
          color="primary"
          size="3em"
        />
        <div class="q-pt-sm">Please wait...</div>
      </q-card-section>

      <q-separator/>

      <!-- TABLE LIST
        Used to display existing mobile numbers once loaded.
        Each row has a menu (⋮) where the user can click EDIT.
      -->
      <q-markup-table dense v-if="rows.length && !preload" separator="cell">
        <thead>
          <tr class="bg-grey-2">
            <!-- Action column (menu) -->
            <th class="text-center" width="5%"></th>

            <!-- Mobile number -->
            <th class="text-left">MOBILE NO.</th>

            <!-- Created timestamp -->
            <th class="text-left" width="15%">CREATED AT</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="(row, index) in rows" :key="index">
            <td class="text-center">
              <!-- Row actions menu -->
              <q-btn flat icon="more_vert" size="sm">
                <q-menu>
                  <q-list style="min-width: 100px">
                    <!-- Opens dialog in edit mode -->
                    <q-item clickable v-close-popup @click="edit(row)" class="text-center">
                      <q-item-section class="text-primary text-weight-medium">EDIT</q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </td>

            <!-- Display mobile number -->
            <td class="text-left">{{ row.mobile_no }}</td>

            <!-- Display formatted created date -->
            <td class="text-left">{{ dateReformat(row.created_at) }}</td>
          </tr>
        </tbody>
      </q-markup-table>
    </q-card>
  </div>

  <!-- DIALOG FORM
    Used for both:
    - Creating a new number
    - Updating an existing number
    The form action switches based on ifEdit flag.
  -->
  <q-dialog v-model="dialog">
    <q-card style="width: 700px; max-width: 80vw;">
      <!-- Submit handler chooses update/store depending on ifEdit -->
      <form @submit.prevent="ifEdit ? update() : store()">
        <q-card-section>
          <div class="text-h6">{{ ifEdit ? 'UPDATE MOBILE NO.' : 'NEW MOBILE NO.' }}</div>
          <div class="text-caption text-red">
            Required *
          </div>
        </q-card-section>

        <q-separator/>

        <q-card-section>
          <div>
            <!-- Input for mobile number -->
            <q-input
              filled
              color="dark"
              label="Mobile No. *"
              square
              v-model="form.mobile_no"
              :dense="true"
              autofocus
            />

            <!-- Backend validation error display -->
            <div class="text-caption text-red" v-if="errors.mobile_no && errors">
              {{ errors.mobile_no[0] }}
            </div>
          </div>
        </q-card-section>

        <q-separator/>

        <!-- Action buttons: shown when not submitting -->
        <q-card-section class="bg-white text-teal text-right" v-if="!submitted">
          <q-btn type="submit" :color="ifEdit ? 'primary' : 'green'" :label="ifEdit ? 'Update' : 'Save'"/>
        </q-card-section>

        <!-- Submitting state: shows spinner while API call is in progress -->
        <q-card-section class="text-center" v-if="submitted">
          <q-spinner
            color="primary"
            size="md"
            :thickness="10"
          />
        </q-card-section>

        <q-separator/>
      </form>
    </q-card>
  </q-dialog>
</template>

<script>
import { defineComponent } from 'vue'
import { date } from 'quasar'

export default defineComponent({
  name: 'SMSPage',

  // uuid identifies which device we are managing phone numbers for
  props: ['uuid'],

  data () {
    return {
      // True while initial list is loading
      preload: true,

      // Mobile number records fetched from backend
      rows: [],

      // Form model used in create/update dialog
      form: {
        id: null,
        name: null, // (not used in template) can be removed if unnecessary
        type: null // (not used in template) can be removed if unnecessary
        // mobile_no is assigned dynamically in create/edit
      },

      // Controls the dialog visibility
      dialog: false,

      // Holds the row being edited (for update request)
      object: null,

      // Determines whether dialog is in Edit mode or Create mode
      ifEdit: false,

      // Holds validation errors from backend (Laravel 422 errors usually)
      errors: [],

      // True while saving/updating to disable buttons and show spinner
      submitted: false
    }
  },

  // Fetch list once component is created
  created () {
    this.index()
  },

  methods: {
    // Formats a datetime to a readable UI string
    dateReformat (param) {
      return date.formatDate(param, 'MMM DD, YYYY - h:mm a')
    },

    /**
     * INDEX / LIST
     * Used to fetch all mobile numbers for the current device UUID.
     * Sets rows then disables preload spinner.
     */
    index () {
      this.$api.get('/cms/mobile-numbers?uuid=' + this.uuid, {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      }).then(response => {
        this.rows = response.data
        this.preload = false
      })
    },

    /**
     * CREATE (open dialog for new record)
     * Used to reset form and switch dialog to "create" mode.
     */
    create () {
      this.dialog = true
      this.ifEdit = false
      this.errors = []
      this.submitted = false

      // Reset form values
      this.form.id = null
      this.form.mobile_no = null
    },

    /**
     * STORE (create new mobile number)
     * Sends POST request to backend and links number to device_uuid.
     * On success: refresh list, close dialog, show success toast.
     */
    store () {
      this.submitted = true
      this.errors = []

      this.$api.post('cms/mobile-numbers', {
        mobile_no: this.form.mobile_no,
        device_uuid: this.uuid
      }, {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      })
        .then(() => {
          // Refresh list so table shows the new number
          this.index()

          this.submitted = false
          this.dialog = false

          this.$q.notify({
            progress: true,
            type: 'positive',
            message: 'Success',
            icon: 'check'
          })
        })
        .catch(error => {
          // Show validation errors (commonly error.response.data.errors)
          this.errors = error.response.data.errors
          this.submitted = false
        })
    },

    /**
     * EDIT (open dialog with existing row values)
     * Sets dialog to edit mode and pre-fills the form.
     */
    edit (param) {
      this.dialog = true
      this.ifEdit = true
      this.errors = false
      this.submitted = false

      // Save row reference so update() knows the ID
      this.object = param

      // Pre-fill form
      this.form.id = param.id
      this.form.mobile_no = param.mobile_no
    },

    /**
     * UPDATE (update existing mobile number)
     * Uses POST + _method=PUT pattern (Laravel) to update record.
     * On success: update table row locally and close dialog.
     */
    update () {
      this.submitted = true
      this.errors = []

      this.$api.post('cms/mobile-numbers/' + this.object.id, {
        mobile_no: this.form.mobile_no,
        _method: 'PUT'
      }, {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      })
        .then(() => {
          // Update the displayed row without refetching everything
          this.object.mobile_no = this.form.mobile_no

          this.dialog = false

          this.$q.notify({
            progress: true,
            type: 'positive',
            message: 'Success',
            icon: 'check'
          })
        })
        .catch(error => {
          this.errors = error.response.data.errors
          this.submitted = false
        })
    }
  }
})
</script>
