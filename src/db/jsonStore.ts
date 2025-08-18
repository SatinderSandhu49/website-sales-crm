import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_DIR = path.join(process.cwd(), 'data')

export class JsonStore {
  private static async ensureDir() {
    try {
      await fs.access(DB_DIR)
    } catch {
      await fs.mkdir(DB_DIR, { recursive: true })
    }
  }

  private static getFilePath(collection: string) {
    return path.join(DB_DIR, `${collection}.json`)
  }

  static async read(collection: string): Promise<any[]> {
    await this.ensureDir()
    try {
      const data = await fs.readFile(this.getFilePath(collection), 'utf-8')
      return JSON.parse(data)
    } catch {
      return []
    }
  }

  static async write(collection: string, data: any[]): Promise<void> {
    await this.ensureDir()
    await fs.writeFile(this.getFilePath(collection), JSON.stringify(data, null, 2))
  }

  static async insert(collection: string, item: any): Promise<any> {
    const data = await this.read(collection)
    const newItem = { ...item, _id: Date.now().toString(), createdAt: new Date() }
    data.push(newItem)
    await this.write(collection, data)
    return newItem
  }

  static async find(collection: string, filter: any = {}): Promise<any[]> {
    const data = await this.read(collection)
    if (Object.keys(filter).length === 0) return data
    
    return data.filter(item => {
      return Object.keys(filter).every(key => {
        if (key === '_id') return item._id === filter._id
        return item[key] === filter[key]
      })
    })
  }

  static async findOne(collection: string, filter: any): Promise<any | null> {
    const results = await this.find(collection, filter)
    return results[0] || null
  }

  static async update(collection: string, filter: any, update: any): Promise<void> {
    const data = await this.read(collection)
    const index = data.findIndex(item => {
      return Object.keys(filter).every(key => item[key] === filter[key])
    })
    
    if (index !== -1) {
      data[index] = { ...data[index], ...update.set || update, updatedAt: new Date() }
      await this.write(collection, data)
    }
  }

  static async delete(collection: string, filter: any): Promise<void> {
    const data = await this.read(collection)
    const filtered = data.filter(item => {
      return !Object.keys(filter).every(key => item[key] === filter[key])
    })
    await this.write(collection, filtered)
  }
}