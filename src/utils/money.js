const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export const money = value => '₹' + inr.format(value ?? 0)
