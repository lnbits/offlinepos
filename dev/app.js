/* global Vue, Quasar, render */
const origin = new URL(location.href).origin
const channel = new MessageChannel()
let sequence = 0

function bridge(action, fields = {}) {
  const id = String(++sequence)
  return new Promise((resolve, reject) => {
    const port = channel.port1
    const timeout = setTimeout(() => {
      port.removeEventListener('message', receive)
      reject(new Error('LNbits did not respond. Reload before trying again.'))
    }, 30000)
    function receive({data}) {
      if (data.type !== 'lnbits-extension:response' || data.id !== id) return
      clearTimeout(timeout)
      port.removeEventListener('message', receive)
      if (data.ok) resolve(data.data)
      else reject(new Error(data.error || 'LNbits request failed'))
    }
    port.addEventListener('message', receive)
    port.postMessage({type: 'lnbits-extension:request', action, id, ...fields})
  })
}

function api(path, method = 'GET', body = null) {
  return bridge('api', {path: '/api/v1/ext/offlinepos' + path, method, body})
}

function applyTheme(theme) {
  document.body.dataset.theme = theme.name
  document.body.classList.toggle('gradient-bg', Boolean(theme.gradient))
  for (const [k, v] of Object.entries(theme.colors || {}))
    document.documentElement.style.setProperty('--q-' + k, v)
  Quasar.Dark.set(theme.dark)
}

function failure(err) {
  Quasar.Notify.create({type: 'negative', message: err.message})
}

const fields = ['title', 'id', 'key', 'wallet', 'currency']
const app = Vue.createApp({
  render,
  data() {
    return {
      isPublic: true,
      pin: null,
      loading: true,
      saving: false,
      error: '',
      filter: '',
      currency: [],
      wallets: [],
      lnposs: [],
      lnposTable: {
        columns: fields.map(field => ({
          name: field === 'id' ? 'theId' : field,
          field,
          label: field,
          align: 'left'
        })),
        pagination: {rowsPerPage: 10}
      },
      formDialog: {show: false, data: {}}
    }
  },
  computed: {
    valid() {
      const d = this.formDialog.data
      return (
        d.title?.trim() &&
        d.wallet &&
        d.currency &&
        (d.profit === '' ||
          (Number.isFinite(d.profit) && d.profit > -100 && d.profit <= 90))
      )
    }
  },
  async mounted() {
    channel.port1.onmessage = ({data}) => {
      if (data.type === 'lnbits-extension:event' && data.event === 'ui.theme')
        applyTheme(data.data)
    }
    parent.postMessage(
      {type: 'lnbits-extension:connect', id: 'offlinepos'},
      origin,
      [channel.port2]
    )
    try {
      const context = await bridge('context')
      applyTheme(context.theme)
      this.isPublic = context.public
      if (this.isPublic) {
        this.pin = (
          await api('/pin/' + encodeURIComponent(context.routeParams.id))
        ).pin
      } else {
        const metadata = await api('/metadata')
        this.wallets = metadata.wallets
        this.currency = metadata.currencies
        await this.getLnposs()
      }
    } catch (e) {
      this.error = e.message
    } finally {
      this.loading = false
    }
  },
  methods: {
    async getLnposs() {
      const devices = []
      let total
      do {
        const page = await api('/devices?offset=' + devices.length)
        total = page.total
        if (!page.devices.length) break
        devices.push(...page.devices)
      } while (devices.length < total)
      this.lnposs = devices
    },
    cancelLnpos() {
      this.formDialog.show = false
    },
    closeFormDialog() {
      this.formDialog.data = {}
    },
    openNew() {
      this.formDialog = {
        show: true,
        data: {
          title: '',
          wallet: this.wallets[0]?.value,
          currency: 'sat',
          profit: 0
        }
      }
    },
    openUpdateLnpos(id) {
      this.formDialog = {
        show: true,
        data: {...this.lnposs.find(d => d.id === id)}
      }
    },
    async sendFormData() {
      if (!this.valid || this.saving) return
      this.saving = true
      try {
        const {id, title, wallet, currency, profit} = this.formDialog.data
        const data = {title, wallet, currency, profit: profit || 0, origin}
        if (id) await api('/devices/' + id, 'PUT', data)
        else await api('/devices', 'POST', data)
        this.cancelLnpos()
        await this.getLnposs()
      } catch (err) {
        failure(err)
      } finally {
        this.saving = false
      }
    },
    deleteLnpos(id) {
      this.$q
        .dialog({
          message: 'Are you sure you want to delete this pay link?',
          cancel: true
        })
        .onOk(async () => {
          try {
            await api('/devices/' + id, 'DELETE')
            this.lnposs = this.lnposs.filter(d => d.id !== id)
          } catch (err) {
            failure(err)
          }
        })
    },
    async copyDeviceString(id) {
      const d = this.lnposs.find(row => row.id === id)
      const value =
        d.origin +
        '/api/v1/ext/offlinepos/v2/lnurl/' +
        d.id +
        ',' +
        d.key +
        ',' +
        d.currency
      try {
        await navigator.clipboard.writeText(value)
        this.$q.notify({message: 'Device string copied.', timeout: 1000})
      } catch {
        this.$q.dialog({title: 'Copy LNPoS device string', message: value})
      }
    },
    learn() {
      bridge('navigation.open_new_tab', {
        url: 'https://lnbits.github.io/lnpos'
      }).catch(failure)
    },
    exportCSV() {
      bridge('ui.download_csv', {
        filename: 'lnpos.csv',
        columns: fields,
        rows: this.lnposs.map(d => fields.map(k => d[k]))
      }).catch(failure)
    }
  }
})
app.use(Quasar)
app.mount('#app')
