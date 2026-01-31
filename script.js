function qs(id){return document.getElementById(id)}

// Lista de capitais brasileiras (nome -> [lat, lon])
const capitals = {
  'Acre - Rio Branco': [-9.97499, -67.8243],
  'Alagoas - Maceió': [-9.665992, -35.735],
  'Amapá - Macapá': [0.034, -51.0705],
  'Amazonas - Manaus': [-3.119028, -60.021731],
  'Bahia - Salvador': [-12.977749, -38.501629],
  'Ceará - Fortaleza': [-3.71722, -38.543369],
  'Distrito Federal - Brasília': [-15.793889, -47.882778],
  'Espírito Santo - Vitória': [-20.3155, -40.3128],
  'Goiás - Goiânia': [-16.686389, -49.264444],
  'Maranhão - São Luís': [-2.529722, -44.302778],
  'Mato Grosso - Cuiabá': [-15.601111, -56.097778],
  'Mato Grosso do Sul - Campo Grande': [-20.442778, -54.646111],
  'Minas Gerais - Belo Horizonte': [-19.916682, -43.934493],
  'Pará - Belém': [-1.455833, -48.503887],
  'Paraíba - João Pessoa': [-7.119495, -34.845000],
  'Paraná - Curitiba': [-25.428954, -49.267137],
  'Pernambuco - Recife': [-8.047562, -34.876964],
  'Piauí - Teresina': [-5.091944, -42.803889],
  'Rio de Janeiro - Rio de Janeiro': [-22.906847, -43.172897],
  'Rio Grande do Norte - Natal': [-5.794484, -35.211],
  'Rio Grande do Sul - Porto Alegre': [-30.034647, -51.217658],
  'Rondônia - Porto Velho': [-8.76077, -63.8999],
  'Roraima - Boa Vista': [2.8236, -60.6758],
  'Santa Catarina - Florianópolis': [-27.5949, -48.5477],
  'São Paulo - São Paulo': [-23.55052, -46.633308],
  'Sergipe - Aracaju': [-10.9472, -37.0731],
  'Tocantins - Palmas': [-10.1844, -48.3336]
}

// Fatores por km (kg CO2 por passageiro-km)
const transportFactors = {
  car: 0.18,   // 🚗
  bus: 0.05,   // 🚌
  plane: 0.11, // ✈️ (média por passageiro-km)
  train: 0.04  // 🚆
}

function populateCapitalSelects(){
  const origin = qs('origin-capital')
  const dest = qs('dest-capital')
  origin.innerHTML = ''
  dest.innerHTML = ''
  for(const key of Object.keys(capitals)){
    const o = document.createElement('option')
    o.value = key
    o.textContent = key
    const d = o.cloneNode(true)
    origin.appendChild(o)
    dest.appendChild(d)
  }
  // set defaults
  origin.value = 'Distrito Federal - Brasília'
  dest.value = 'São Paulo - São Paulo'
}

function toRad(v){return v*Math.PI/180}
function haversine([lat1,lon1],[lat2,lon2]){
  const R = 6371 // km
  const dLat = toRad(lat2-lat1)
  const dLon = toRad(lon2-lon1)
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2)) * Math.sin(dLon/2)**2
  const c = 2*Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return R*c
}

function calcula(){
  // mantenha cálculos anteriores (carro, energia etc.)
  // entradas antigas
  const carKmWeek = parseFloat(qs('car-km-week').value) || 0
  const carEff = parseFloat(qs('car-eff').value) || 0
  const carFuel = qs('car-fuel').value
  const flightsKmYear = parseFloat(qs('flights-km-year').value) || 0
  const elecKwhMonth = parseFloat(qs('elec-kwh-month').value) || 0
  const gasM3Month = parseFloat(qs('gas-m3-month').value) || 0
  const wasteKgWeek = parseFloat(qs('waste-kg-week').value) || 0

  const fGasoline = parseFloat(qs('factor-gasoline').value) || 2.31
  const fDiesel = parseFloat(qs('factor-diesel').value) || 2.68
  const fElec = parseFloat(qs('factor-elec').value) || 0.233
  const fGas = parseFloat(qs('factor-gas').value) || 2.0
  const fWaste = parseFloat(qs('factor-waste').value) || 0.1

  const carKmYear = carKmWeek * 52
  const litersYear = carEff>0 ? (carKmYear / carEff) : 0
  const carFactor = carFuel === 'diesel' ? fDiesel : fGasoline
  const carEmissions = litersYear * carFactor
  const flightsEmissions = flightsKmYear * 0.115
  const elecEmissions = elecKwhMonth * 12 * fElec
  const gasEmissions = gasM3Month * 12 * fGas
  const wasteEmissions = wasteKgWeek * 52 * fWaste

  const breakdown = {
    'Carro (ano)': carEmissions,
    'Voos (ano)': flightsEmissions,
    'Eletricidade (ano)': elecEmissions,
    'Gás natural (ano)': gasEmissions,
    'Resíduos (ano)': wasteEmissions
  }

  // cálculo entre capitais
  const originKey = qs('origin-capital').value
  const destKey = qs('dest-capital').value
  const mode = qs('transport-mode').value
  let tripDistance = 0
  let tripEmissions = 0
  if(originKey && destKey){
    const a = capitals[originKey]
    const b = capitals[destKey]
    if(a && b){
      tripDistance = haversine(a,b)
      const factor = transportFactors[mode] || 0.18
      tripEmissions = tripDistance * factor
    }
  }

  const total = Object.values(breakdown).reduce((s,v)=>s+v,0)

  renderResults(breakdown,total, {originKey,destKey,mode,tripDistance,tripEmissions})
}

function renderResults(breakdown,total, trip){
  const out = qs('results-output')
  out.innerHTML = ''
  for(const k in breakdown){
    const v = breakdown[k]
    const item = document.createElement('div')
    item.innerHTML = `<strong>${k}</strong><div>${v.toFixed(2)} kg CO₂</div>`
    out.appendChild(item)
  }

  // Trip results
  if(trip && trip.originKey && trip.destKey){
    const tripDiv = document.createElement('div')
    tripDiv.style.gridColumn = '1 / -1'
    const emoji = ({car:'🚗',bus:'🚌',plane:'✈️',train:'🚆'})[trip.mode] || '🚗'
    tripDiv.innerHTML = `<strong>Viagem:</strong> ${trip.originKey} → ${trip.destKey} <br>`+
                        `<strong>Meio:</strong> ${emoji} ${trip.mode} — <strong>Distância:</strong> ${trip.tripDistance.toFixed(1)} km — <strong>Emissões (1 passageiro, ida):</strong> ${trip.tripEmissions.toFixed(2)} kg CO₂` 
    out.appendChild(tripDiv)
  }

  qs('total-output').textContent = `Total anual: ${total.toFixed(2)} kg CO₂` 
}

document.addEventListener('DOMContentLoaded', ()=>{
  populateCapitalSelects()
  qs('calculate').addEventListener('click', calcula)
  calcula()
})
