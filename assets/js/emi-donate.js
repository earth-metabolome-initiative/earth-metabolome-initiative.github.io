(() => {
  const root = document.querySelector('[data-emi-donate]')
  if (!root) return

  const plans = { monthly: root.dataset.paypalMonthlyPlan, yearly: root.dataset.paypalYearlyPlan }
  const periods = { monthly: 'month', yearly: 'year' }
  const otherAmount = root.querySelector('[data-emi-donate-other]')
  const otherChoice = root.querySelector('#emi-donate-amount-other')
  const amountError = root.querySelector('[data-emi-donate-error]')
  const summary = root.querySelector('[data-emi-donate-summary]')
  const status = root.querySelector('[data-emi-donate-status]')
  const minimum = Number(otherAmount.min)
  const maximum = Number(otherAmount.max)
  let buttonActions = null
  let payPalRequested = false
  let pending = null

  const frequency = () => root.querySelector('[name="emi-donate-frequency"]:checked').value

  const amount = () => {
    const choice = root.querySelector('[name="emi-donate-amount"]:checked').value
    const text = choice === 'other' ? otherAmount.value.trim() : choice
    if (!/^\d+$/.test(text)) return null
    const value = Number(text)
    return value >= minimum && value <= maximum ? value : null
  }

  const showStatus = (kind, ...parts) => {
    status.replaceChildren(...parts)
    status.classList.remove('alert-success', 'alert-warning', 'alert-danger')
    status.classList.add(`alert-${kind}`)
    status.hidden = false
  }

  const renderButton = () => {
    window.paypal.Buttons({
      style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'subscribe' },
      onInit: (data, actions) => {
        buttonActions = actions
        update()
      },
      onClick: (data, actions) => (amount() === null ? actions.reject() : actions.resolve()),
      createSubscription: (data, actions) => {
        pending = { frequency: frequency(), amount: amount() }
        return actions.subscription.create({ plan_id: plans[pending.frequency], quantity: String(pending.amount) })
      },
      onApprove: data => {
        root.querySelector('[data-emi-donate-frequencies]').hidden = true
        root.querySelector('[data-emi-donate-panel="recurring"]').hidden = true
        const reference = document.createElement('strong')
        reference.className = 'text-nowrap'
        reference.textContent = data.subscriptionID
        showStatus('success', `Thank you! Your ${pending.frequency} gift of CHF ${pending.amount} is set up. PayPal reference: `, reference, '.')
        status.focus()
      },
      onCancel: () => showStatus('warning', 'PayPal was closed before you confirmed, so no gift was set up.'),
      onError: error => {
        console.error(error)
        showStatus('danger', 'PayPal could not set up the gift. Please try again, or give once instead.')
      }
    }).render(root.querySelector('[data-emi-donate-paypal]'))
  }

  const loadPayPal = () => {
    payPalRequested = true
    const parameters = new URLSearchParams({
      'client-id': root.dataset.paypalClientId,
      components: 'buttons',
      currency: 'CHF',
      intent: 'subscription',
      vault: 'true',
      'disable-funding': 'venmo'
    })
    const script = document.createElement('script')
    script.src = `https://www.paypal.com/sdk/js?${parameters}`
    script.addEventListener('load', renderButton)
    script.addEventListener('error', () => showStatus('danger', 'PayPal could not be loaded. Please try again later, or give once instead.'))
    document.head.append(script)
  }

  function update () {
    const recurring = frequency() !== 'once'
    root.querySelector('[data-emi-donate-panel="once"]').hidden = recurring
    root.querySelector('[data-emi-donate-panel="recurring"]').hidden = !recurring
    if (!recurring) return

    const value = amount()
    amountError.hidden = value !== null
    summary.textContent = value === null ? '' : `You give CHF ${value} every ${periods[frequency()]}.`
    if (buttonActions) {
      if (value === null) {
        buttonActions.disable()
      } else {
        buttonActions.enable()
      }
    }
    if (!payPalRequested) loadPayPal()
  }

  otherAmount.addEventListener('input', () => {
    otherChoice.checked = true
    update()
  })
  root.addEventListener('change', update)
  root.querySelector('[data-emi-donate-frequencies]').hidden = false
  update()
})()
