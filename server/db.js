import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '..', 'data')
const dbPath = path.join(dataDir, 'db.json')

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

const defaultData = {
  products: [],
  settings: {
    qrImage: '',
    phones: { whatsapp: '', call: '' },
    adminPasswordHash: '',
  },
}

const adapter = new JSONFile(dbPath)
export const db = new Low(adapter, defaultData)

export async function initDb() {
  await db.read()
  db.data ||= structuredClone(defaultData)
  db.data.products ||= []
  db.data.settings ||= structuredClone(defaultData.settings)
  db.data.settings.phones ||= { whatsapp: '', call: '' }
  await db.write()
  return db
}
