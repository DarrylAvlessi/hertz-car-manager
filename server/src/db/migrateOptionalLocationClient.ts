import mysql from "mysql2/promise"
import { loadEnv } from "../config/env.js"

async function main(): Promise<void> {
  const env = loadEnv()
  if (env.DB_DRIVER !== "mysql") {
    throw new Error("Cette migration exige DB_DRIVER=mysql dans server/.env.")
  }

  const pool = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 1,
  })

  try {
    const [columns] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT IS_NULLABLE
         FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'location'
          AND COLUMN_NAME = 'id_client'`,
    )

    if (!columns[0]) {
      throw new Error(
        `La colonne location.id_client n'existe pas dans la base ${env.DB_NAME}.`,
      )
    }

    if (columns[0].IS_NULLABLE === "NO") {
      await pool.query("ALTER TABLE location MODIFY COLUMN id_client INT NULL")
    }

    console.log("Le client est facultatif pour les locations.")
  } finally {
    await pool.end()
  }
}

main().catch((error: unknown) => {
  console.error(
    "Migration du client facultatif impossible :",
    error instanceof Error ? error.message : error,
  )
  process.exitCode = 1
})
