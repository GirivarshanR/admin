const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export const money = value => 'Rs ' + inr.format(value ?? 0)
