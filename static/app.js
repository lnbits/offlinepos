// Generated from dev/App.html and dev/app.js
const render = (() => {
const { toDisplayString: _toDisplayString, openBlock: _openBlock, createElementBlock: _createElementBlock, createCommentVNode: _createCommentVNode, resolveComponent: _resolveComponent, createBlock: _createBlock, createElementVNode: _createElementVNode, withCtx: _withCtx, createVNode: _createVNode, createTextVNode: _createTextVNode, renderList: _renderList, Fragment: _Fragment, withModifiers: _withModifiers } = Vue

return function render(_ctx, _cache) {
  const _component_q_spinner = _resolveComponent("q-spinner")
  const _component_q_icon = _resolveComponent("q-icon")
  const _component_q_card_section = _resolveComponent("q-card-section")
  const _component_q_card = _resolveComponent("q-card")
  const _component_q_btn = _resolveComponent("q-btn")
  const _component_q_input = _resolveComponent("q-input")
  const _component_q_th = _resolveComponent("q-th")
  const _component_q_tr = _resolveComponent("q-tr")
  const _component_q_tooltip = _resolveComponent("q-tooltip")
  const _component_q_td = _resolveComponent("q-td")
  const _component_q_table = _resolveComponent("q-table")
  const _component_q_separator = _resolveComponent("q-separator")
  const _component_q_select = _resolveComponent("q-select")
  const _component_q_dialog = _resolveComponent("q-dialog")

  return (_openBlock(), _createElementBlock(_Fragment, null, [
    (_ctx.error)
      ? (_openBlock(), _createElementBlock("p", {
          key: 0,
          role: "alert",
          class: "text-negative"
        }, _toDisplayString(_ctx.error), 1 /* TEXT */))
      : _createCommentVNode("v-if", true),
    (_ctx.loading)
      ? (_openBlock(), _createBlock(_component_q_spinner, {
          key: 1,
          size: "2em",
          color: "primary"
        }))
      : (_ctx.isPublic)
        ? (_openBlock(), _createElementBlock("div", {
            key: 2,
            class: "row q-col-gutter-md justify-center"
          }, [
            _createElementVNode("div", { class: "col-12 col-md-7 col-lg-6 q-gutter-y-md" }, [
              _createVNode(_component_q_card, { class: "q-pa-lg" }, {
                default: _withCtx(() => [
                  _createVNode(_component_q_card_section, { class: "q-pa-none text-center" }, {
                    default: _withCtx(() => [
                      _createElementVNode("h3", { class: "q-my-none" }, _toDisplayString(_ctx.pin ?? 'LNURL-pay not paid'), 1 /* TEXT */),
                      _createElementVNode("br"),
                      (_ctx.pin === null)
                        ? (_openBlock(), _createBlock(_component_q_icon, {
                            key: 0,
                            name: "warning",
                            class: "text-grey warning"
                          }))
                        : _createCommentVNode("v-if", true)
                    ]),
                    _: 1 /* STABLE */
                  })
                ]),
                _: 1 /* STABLE */
              })
            ])
          ]))
        : (_openBlock(), _createElementBlock("div", {
            key: 3,
            class: "row q-col-gutter-md"
          }, [
            _createElementVNode("div", { class: "col-12 col-md-7 q-gutter-y-md" }, [
              _createVNode(_component_q_card, null, {
                default: _withCtx(() => [
                  _createVNode(_component_q_card_section, null, {
                    default: _withCtx(() => [
                      _createVNode(_component_q_btn, {
                        unelevated: "",
                        color: "primary",
                        onClick: $event => (_ctx.openNew())
                      }, {
                        default: _withCtx(() => [
                          _createTextVNode("New LNPoS ")
                        ]),
                        _: 1 /* STABLE */
                      }, 8 /* PROPS */, ["onClick"])
                    ]),
                    _: 1 /* STABLE */
                  })
                ]),
                _: 1 /* STABLE */
              }),
              _createVNode(_component_q_card, null, {
                default: _withCtx(() => [
                  _createVNode(_component_q_card_section, null, {
                    default: _withCtx(() => [
                      _createElementVNode("div", { class: "row items-center no-wrap q-mb-md" }, [
                        _createElementVNode("div", { class: "col" }, [
                          _createElementVNode("h5", { class: "text-subtitle1 q-my-none" }, "LNPoS")
                        ]),
                        _createElementVNode("div", { class: "col-auto" }, [
                          _createVNode(_component_q_input, {
                            borderless: "",
                            dense: "",
                            debounce: "300",
                            modelValue: _ctx.filter,
                            "onUpdate:modelValue": $event => ((_ctx.filter) = $event),
                            placeholder: "Search"
                          }, {
                            append: _withCtx(() => [
                              _createVNode(_component_q_icon, { name: "search" })
                            ]),
                            _: 1 /* STABLE */
                          }, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
                          _createVNode(_component_q_btn, {
                            flat: "",
                            color: "grey",
                            onClick: _ctx.exportCSV
                          }, {
                            default: _withCtx(() => [
                              _createTextVNode("Export to CSV")
                            ]),
                            _: 1 /* STABLE */
                          }, 8 /* PROPS */, ["onClick"])
                        ])
                      ]),
                      _createVNode(_component_q_table, {
                        flat: "",
                        dense: "",
                        rows: _ctx.lnposs,
                        "row-key": "id",
                        columns: _ctx.lnposTable.columns,
                        pagination: _ctx.lnposTable.pagination,
                        "onUpdate:pagination": $event => ((_ctx.lnposTable.pagination) = $event),
                        filter: _ctx.filter
                      }, {
                        header: _withCtx((props) => [
                          _createVNode(_component_q_tr, { props: props }, {
                            default: _withCtx(() => [
                              _createVNode(_component_q_th, { class: "action" }),
                              _createVNode(_component_q_th, { class: "action" }),
                              _createVNode(_component_q_th, { class: "action" }),
                              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(props.cols, (col) => {
                                return (_openBlock(), _createBlock(_component_q_th, {
                                  key: col.name,
                                  props: props,
                                  "auto-width": ""
                                }, {
                                  default: _withCtx(() => [
                                    (col.name != 'id')
                                      ? (_openBlock(), _createElementBlock("div", {
                                          key: 0,
                                          textContent: _toDisplayString(col.label)
                                        }, null, 8 /* PROPS */, ["textContent"]))
                                      : _createCommentVNode("v-if", true)
                                  ]),
                                  _: 2 /* DYNAMIC */
                                }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"]))
                              }), 128 /* KEYED_FRAGMENT */))
                            ]),
                            _: 2 /* DYNAMIC */
                          }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"])
                        ]),
                        body: _withCtx((props) => [
                          _createVNode(_component_q_tr, { props: props }, {
                            default: _withCtx(() => [
                              _createVNode(_component_q_td, null, {
                                default: _withCtx(() => [
                                  _createVNode(_component_q_btn, {
                                    flat: "",
                                    dense: "",
                                    size: "xs",
                                    onClick: $event => (_ctx.openUpdateLnpos(props.row.id)),
                                    icon: "edit",
                                    color: "blue"
                                  }, {
                                    default: _withCtx(() => [
                                      _createVNode(_component_q_tooltip, null, {
                                        default: _withCtx(() => [
                                          _createTextVNode("Edit LNPoS")
                                        ]),
                                        _: 1 /* STABLE */
                                      })
                                    ]),
                                    _: 1 /* STABLE */
                                  }, 8 /* PROPS */, ["onClick"])
                                ]),
                                _: 2 /* DYNAMIC */
                              }, 1024 /* DYNAMIC_SLOTS */),
                              _createVNode(_component_q_td, null, {
                                default: _withCtx(() => [
                                  _createVNode(_component_q_btn, {
                                    flat: "",
                                    dense: "",
                                    size: "xs",
                                    onClick: $event => (_ctx.deleteLnpos(props.row.id)),
                                    icon: "cancel",
                                    color: "pink"
                                  }, {
                                    default: _withCtx(() => [
                                      _createVNode(_component_q_tooltip, null, {
                                        default: _withCtx(() => [
                                          _createTextVNode("Delete LNPoS")
                                        ]),
                                        _: 1 /* STABLE */
                                      })
                                    ]),
                                    _: 1 /* STABLE */
                                  }, 8 /* PROPS */, ["onClick"])
                                ]),
                                _: 2 /* DYNAMIC */
                              }, 1024 /* DYNAMIC_SLOTS */),
                              _createVNode(_component_q_td, null, {
                                default: _withCtx(() => [
                                  _createVNode(_component_q_btn, {
                                    flat: "",
                                    dense: "",
                                    size: "xs",
                                    onClick: $event => (_ctx.copyDeviceString(props.row.id)),
                                    icon: "perm_data_setting",
                                    color: "primary"
                                  }, {
                                    default: _withCtx(() => [
                                      _createVNode(_component_q_tooltip, null, {
                                        default: _withCtx(() => [
                                          _createTextVNode("LNPoS Device string")
                                        ]),
                                        _: 1 /* STABLE */
                                      })
                                    ]),
                                    _: 1 /* STABLE */
                                  }, 8 /* PROPS */, ["onClick"])
                                ]),
                                _: 2 /* DYNAMIC */
                              }, 1024 /* DYNAMIC_SLOTS */),
                              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(props.cols, (col) => {
                                return (_openBlock(), _createBlock(_component_q_td, {
                                  key: col.name,
                                  props: props,
                                  "auto-width": ""
                                }, {
                                  default: _withCtx(() => [
                                    (col.name != 'id')
                                      ? (_openBlock(), _createElementBlock("div", {
                                          key: 0,
                                          textContent: _toDisplayString(col.value)
                                        }, null, 8 /* PROPS */, ["textContent"]))
                                      : _createCommentVNode("v-if", true)
                                  ]),
                                  _: 2 /* DYNAMIC */
                                }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"]))
                              }), 128 /* KEYED_FRAGMENT */))
                            ]),
                            _: 2 /* DYNAMIC */
                          }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"])
                        ]),
                        _: 1 /* STABLE */
                      }, 8 /* PROPS */, ["rows", "columns", "pagination", "onUpdate:pagination", "filter"])
                    ]),
                    _: 1 /* STABLE */
                  })
                ]),
                _: 1 /* STABLE */
              })
            ]),
            _createElementVNode("div", { class: "col-12 col-md-5 q-gutter-y-md" }, [
              _createVNode(_component_q_card, null, {
                default: _withCtx(() => [
                  _createVNode(_component_q_card_section, null, {
                    default: _withCtx(() => [
                      _createElementVNode("h6", { class: "text-subtitle1 q-my-none" }, "LNbits LNPoS Extension")
                    ]),
                    _: 1 /* STABLE */
                  }),
                  _createVNode(_component_q_separator),
                  _createVNode(_component_q_card_section, null, {
                    default: _withCtx(() => [
                      _createElementVNode("p", null, [
                        _createTextVNode(" For LNURL based Points of Sale, ATMs, and relay devices"),
                        _createElementVNode("br"),
                        _createTextVNode(" LNPoS: "),
                        _createElementVNode("a", {
                          class: "text-secondary",
                          href: "https://lnbits.github.io/lnpos",
                          onClick: _withModifiers(_ctx.learn, ["prevent"])
                        }, " https://lnbits.github.io/lnpos", 8 /* PROPS */, ["onClick"]),
                        _createElementVNode("br")
                      ])
                    ]),
                    _: 1 /* STABLE */
                  })
                ]),
                _: 1 /* STABLE */
              })
            ]),
            _createVNode(_component_q_dialog, {
              modelValue: _ctx.formDialog.show,
              "onUpdate:modelValue": $event => ((_ctx.formDialog.show) = $event),
              onHide: _ctx.closeFormDialog
            }, {
              default: _withCtx(() => [
                _createVNode(_component_q_card, { class: "q-pa-lg q-pt-xl lnbits__dialog-card" }, {
                  default: _withCtx(() => [
                    _createElementVNode("div", { class: "q-gutter-md" }, [
                      _createVNode(_component_q_input, {
                        filled: "",
                        dense: "",
                        modelValue: _ctx.formDialog.data.title,
                        "onUpdate:modelValue": $event => ((_ctx.formDialog.data.title) = $event),
                        modelModifiers: { trim: true },
                        type: "text",
                        label: "Title"
                      }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
                      _createVNode(_component_q_select, {
                        filled: "",
                        dense: "",
                        "emit-value": "",
                        "map-options": "",
                        modelValue: _ctx.formDialog.data.wallet,
                        "onUpdate:modelValue": $event => ((_ctx.formDialog.data.wallet) = $event),
                        options: _ctx.wallets,
                        label: "Wallet *"
                      }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "options"]),
                      _createVNode(_component_q_select, {
                        filled: "",
                        dense: "",
                        modelValue: _ctx.formDialog.data.currency,
                        "onUpdate:modelValue": $event => ((_ctx.formDialog.data.currency) = $event),
                        modelModifiers: { trim: true },
                        type: "text",
                        label: "Fiat currency for device",
                        options: _ctx.currency
                      }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "options"]),
                      _createVNode(_component_q_input, {
                        filled: "",
                        dense: "",
                        modelValue: _ctx.formDialog.data.profit,
                        "onUpdate:modelValue": $event => ((_ctx.formDialog.data.profit) = $event),
                        modelModifiers: { number: true },
                        type: "number",
                        max: "90",
                        label: "Profit margin"
                      }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
                      _createElementVNode("div", { class: "row q-mt-lg" }, [
                        (_ctx.formDialog.data.id)
                          ? (_openBlock(), _createBlock(_component_q_btn, {
                              key: 0,
                              unelevated: "",
                              color: "primary",
                              disable: !_ctx.valid,
                              type: "button",
                              onClick: _ctx.sendFormData,
                              loading: _ctx.saving
                            }, {
                              default: _withCtx(() => [
                                _createTextVNode("Update LNPoS")
                              ]),
                              _: 1 /* STABLE */
                            }, 8 /* PROPS */, ["disable", "onClick", "loading"]))
                          : (_openBlock(), _createBlock(_component_q_btn, {
                              key: 1,
                              unelevated: "",
                              color: "primary",
                              disable: _ctx.formDialog.data.title == '',
                              type: "button",
                              onClick: _ctx.sendFormData,
                              loading: _ctx.saving
                            }, {
                              default: _withCtx(() => [
                                _createTextVNode("Create LNPoS")
                              ]),
                              _: 1 /* STABLE */
                            }, 8 /* PROPS */, ["disable", "onClick", "loading"])),
                        _createVNode(_component_q_btn, {
                          onClick: _ctx.cancelLnpos,
                          flat: "",
                          color: "grey",
                          class: "q-ml-auto"
                        }, {
                          default: _withCtx(() => [
                            _createTextVNode("Cancel")
                          ]),
                          _: 1 /* STABLE */
                        }, 8 /* PROPS */, ["onClick"])
                      ])
                    ])
                  ]),
                  _: 1 /* STABLE */
                })
              ]),
              _: 1 /* STABLE */
            }, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "onHide"])
          ]))
  ], 64 /* STABLE_FRAGMENT */))
}
})()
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
