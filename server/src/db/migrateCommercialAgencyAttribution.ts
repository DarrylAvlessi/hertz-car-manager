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
    for (const table of [
      "agence",
      "commercial",
      "location",
      "sous_location",
    ]) {
      const [tables] = await pool.query<mysql.RowDataPacket[]>(
        `SELECT COUNT(*) AS total
           FROM INFORMATION_SCHEMA.TABLES
          WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = ?`,
        [table],
      )
      if (Number(tables[0]?.total) === 0) {
        throw new Error(`La table ${table} n'existe pas dans ${env.DB_NAME}.`)
      }
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS commercial_agence_historique (
        id_commercial_agence_historique INT AUTO_INCREMENT PRIMARY KEY,
        id_commercial                   INT NOT NULL,
        id_agence                       INT NOT NULL,
        date_debut                      DATETIME NOT NULL,
        date_fin                        DATETIME NULL,
        INDEX idx_commercial_agence_historique_dates (id_commercial, date_debut, date_fin),
        CONSTRAINT fk_commercial_agence_historique_commercial
          FOREIGN KEY (id_commercial) REFERENCES commercial(id_commercial) ON DELETE CASCADE,
        CONSTRAINT fk_commercial_agence_historique_agence
          FOREIGN KEY (id_agence) REFERENCES agence(id_agence) ON DELETE RESTRICT
      ) ENGINE=InnoDB
    `)

    const [locationAgencyColumn] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'location'
          AND COLUMN_NAME = 'id_agence'`,
    )
    if (Number(locationAgencyColumn[0]?.total) === 0) {
      throw new Error("La colonne location.id_agence est introuvable.")
    }

    const [subLocationAgencyColumn] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'sous_location'
          AND COLUMN_NAME = 'id_agence'`,
    )
    if (Number(subLocationAgencyColumn[0]?.total) === 0) {
      await pool.query(
        "ALTER TABLE sous_location ADD COLUMN id_agence INT NULL AFTER id_commercial",
      )
    }

    const [agencyForeignKey] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = DATABASE()
          AND TABLE_NAME = 'sous_location'
          AND CONSTRAINT_NAME = 'fk_sous_location_agence'`,
    )
    if (Number(agencyForeignKey[0]?.total) === 0) {
      await pool.query(
        `ALTER TABLE sous_location
           ADD CONSTRAINT fk_sous_location_agence
           FOREIGN KEY (id_agence) REFERENCES agence(id_agence)
           ON DELETE SET NULL`,
      )
    }

    const [agencyIndex] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'sous_location'
          AND INDEX_NAME = 'idx_sous_location_agence'`,
    )
    if (Number(agencyIndex[0]?.total) === 0) {
      await pool.query(
        "CREATE INDEX idx_sous_location_agence ON sous_location (id_agence)",
      )
    }

    await pool.query(`
      UPDATE location l
      JOIN commercial c ON c.id_commercial = l.id_commercial
         SET l.id_agence = c.id_agence
       WHERE l.id_agence IS NULL
         AND c.id_agence IS NOT NULL
    `)
    await pool.query(`
      UPDATE sous_location sl
      JOIN commercial c ON c.id_commercial = sl.id_commercial
         SET sl.id_agence = c.id_agence
       WHERE sl.id_agence IS NULL
         AND c.id_agence IS NOT NULL
    `)
    await pool.query(`
      INSERT INTO commercial_agence_historique
        (id_commercial, id_agence, date_debut)
      SELECT c.id_commercial, c.id_agence, '1970-01-01 00:00:00'
        FROM commercial c
       WHERE c.id_agence IS NOT NULL
         AND NOT EXISTS (
           SELECT 1
             FROM commercial_agence_historique h
            WHERE h.id_commercial = c.id_commercial
         )
    `)

    console.log("L'attribution d'agence des locations est prête.")
  } finally {
    await pool.end()
  }
}

main().catch((error: unknown) => {
  console.error(
    "Migration d'attribution d'agence impossible :",
    error instanceof Error ? error.message : error,
  )
  process.exitCode = 1
})
