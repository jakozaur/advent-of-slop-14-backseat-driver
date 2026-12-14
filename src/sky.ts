// A postcard skyline behind the moving streets.
export function panorama(view: number) {
  const sky = document.createElement('canvas')
  sky.width = 2000
  sky.height = 1100
  const c = sky.getContext('2d')!
  const gradient = c.createLinearGradient(0, 0, 0, 500)
  gradient.addColorStop(0, '#1dbfea')
  gradient.addColorStop(0.7, '#8de6ed')
  gradient.addColorStop(1, '#ffecbc')
  c.fillStyle = gradient
  c.fillRect(0, 0, 2000, 1100)
  function oval(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    c.fill()
  }
  function line(x: number, y: number, u: number, v: number, width: number, color: string) {
    c.lineWidth = width
    c.strokeStyle = color
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  oval(854, 156, 75, 75, '#fff5b9')
  for (const [x, y, r] of [
    [564, 195, 55],
    [745, 217, 27],
    [1270, 135, 60],
    [1040, 274, 31],
    [1440, 247, 40],
  ] as const) {
    for (let i = 0; i < 6; i++) oval(x + i * r * 0.81, y, r, r * (1.16 + Math.sin(i * 1.6) * 0.69), '#fff4d8')
    oval(x + 2 * r, y + r * 0.48, r * 3.9, r * 0.31, '#ffddb9')
  }
  for (let i = 0; i < 175; i++) {
    const x = i * 12
    oval(x, 406, 115, 74 + 39 * Math.sin(i * 0.14) + 21 * Math.sin(i * 0.36), '#5394af')
    oval(x, 416, 107, 48 + 19 * Math.sin(i * 0.22), '#347998')
  }
  c.fillStyle = '#23aed0'
  c.fillRect(0, 393, 2000, 707)
  for (let i = 0; i < 400; i++)
    ((c.fillStyle = i % 3 ? '#81dadd' : '#ffe6c0'),
      c.fillRect((i * 379) % 2000, 395 + ((i * 31) % 171), (i % 26) + 4, 2))
  if (view === 0) {
    const red = '#e34125',
      shade = '#90263a'
    for (const x of [881, 1164]) {
      for (const s of [-1, 1]) {
        line(x + s * 24, 407, x + s * 20, 94, 15, shade)
        line(x + s * 24 - 3, 407, x + s * 20 - 3, 94, 10, red)
      }
      for (let j = 0; j < 5; j++) line(x - 20, 123 + j * 57, x + 20, 123 + j * 57, 10, red)
      line(x - 39, 399, x + 39, 399, 18, shade)
    }
    for (const x of [598, 881, 1164]) {
      let last = 100
      for (let i = 1; i <= 48; i++) {
        const u = i / 48,
          y = 100 + 653 * u * (1 - u),
          xx = x + 283 * u
        line(xx - 283 / 48, last, xx, y, 5, red)
        if (i % 2 === 0) line(xx, y, xx, 309, 1.7, red)
        last = y
      }
    }
    line(400, 317, 1600, 317, 16, shade)
    line(400, 308, 1600, 308, 9, red)
  } else if (view === 1 || view === 3) {
    for (let i = 0; i < 38; i++) {
      const x = 410 + i * 32
      const top = 238 + 74 * Math.sin(i * 31 + view) + 23 * Math.cos(i)
      c.fillStyle = ['#7ab4c1', '#558aa7', '#97c8cd'][i % 3]!
      c.fillRect(x, top, 70, 200)
      c.fillStyle = '#336784'
      c.fillRect(x, top, 17, 200)
      for (let j = top + 10; j < 400; j += 11) c.fillRect(x + 23, j, 42, 3)
    }
    const tx = view === 1 ? 995 : 863
    c.fillStyle = '#f8edd3'
    c.beginPath()
    c.moveTo(tx, 46)
    c.lineTo(tx - 63, 411)
    c.lineTo(tx + 63, 411)
    c.fill()
    c.fillStyle = '#7098ad'
    c.beginPath()
    c.moveTo(tx, 46)
    c.lineTo(tx - 63, 411)
    c.lineTo(tx - 17, 411)
    c.fill()
    for (let j = 0; j < 20; j++) c.fillRect(tx - j * 0.69, 162 + 10 * j, 13 + 1.9 * j, 4)
  } else {
    for (let i = 0; i < 21; i++) oval(400 + i * 63, 340, 155, 90 + 52 * Math.sin(i * 0.65), '#519574')
    for (let i = 0; i < 25; i++) oval(400 + i * 55, 389, 148, 88 + 42 * Math.sin(i * 0.66), '#87b761')
    c.fillStyle = '#fff5da'
    c.fillRect(980, 145, 49, 222)
    c.fillRect(974, 120, 61, 44)
    c.fillStyle = '#427594'
    for (let i = 0; i < 5; i++) c.fillRect(979 + 11 * i, 126, 6, 26)
  }
  for (let i = 0; i < 75; i++) {
    const x = 385 + ((i * 97) % 1260),
      y = 484 + 33 * Math.sin(i * 23)
    c.fillStyle = ['#ffd693', '#fff4cb', '#fba67c', '#ea9180'][i % 4]!
    c.fillRect(x, y, 48, 180)
    c.fillStyle = '#597593'
    c.fillRect(x, y, 48, 5)
    for (let j = 0; j < 3; j++) c.fillRect(x + 5 + j * 13, y + 11, 8, 12)
  }
  for (const x of [944, 990, 1020]) {
    const y = 49 + (x % 39)
    line(x - 12, y, x, y + 7, 3, '#154464')
    line(x, y + 7, x + 12, y - 2, 3, '#154464')
  }
  return sky
}
