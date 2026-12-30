import { useEffect, useState } from "react"
import type { FormEvent } from "react"

import { apiFetch } from "@/shared/api/client"
import { notifyDashboardMutation } from "@/shared/components/dashboardNotifications"
import Icon from "@/shared/components/Icon"
import {
  fetchCommercialFiche,
  type CommercialFicheDto,
} from "@/shared/data/dashboardService"

interface AgencyOption {
  id: number
  nom: string
  code: string
  actif: boolean
}

export default function TransferCommercialAgencyModal({
  id,
  close,
  onSaved,
}: {
  id: number
  close: () => void
  onSaved: () => void
}) {
  const [commercial, setCommercial] = useState<CommercialFicheDto | null>(null)
  const [agencies, setAgencies] = useState<AgencyOption[]>([])
  const [targetAgencyId, setTargetAgencyId] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchCommercialFiche(id),
      apiFetch<AgencyOption[]>("/api/parc/agences"),
    ])
      .then(([record, agencyRows]) => {
        if (!active) return
        setCommercial(record)
        setAgencies(agencyRows)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Chargement des agences impossible",
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!commercial?.agenceId || !targetAgencyId) return

    setSaving(true)
    setError(null)
    try {
      await apiFetch(`/api/commerciaux/${id}/transfert-agence`, {
        method: "POST",
        body: { agenceId: Number(targetAgencyId) },
      })
      notifyDashboardMutation("Commercial transféré vers la nouvelle agence.")
      onSaved()
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Transfert du commercial impossible",
      )
      setSaving(false)
    }
  }

  const currentAgency = agencies.find(
    (agency) => agency.id === commercial?.agenceId,
  )

  return (
    <div
      className="modal-backdrop"
      onClick={() => {
        if (!saving) close()
      }}
    >
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="commercial-agency-transfer-title"
        onSubmit={submit}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="modal-close"
          type="button"
          onClick={close}
          aria-label="Fermer"
          disabled={saving}
        >
          <Icon name="close" />
        </button>
        <p className="kicker">COMMERCIAL</p>
        <h2 id="commercial-agency-transfer-title">Transférer vers une agence</h2>
        {loading ? (
          <p>Chargement…</p>
        ) : (
          <>
            <p>
              {commercial?.nom} · Agence actuelle :{" "}
              <strong>{currentAgency?.nom ?? commercial?.agence ?? "—"}</strong>
            </p>
            <label>
              <span>Nouvelle agence</span>
              <select
                value={targetAgencyId}
                onChange={(event) => setTargetAgencyId(event.target.value)}
                required
                disabled={saving}
              >
                <option value="">Sélectionner une agence</option>
                {agencies
                  .filter(
                    (agency) =>
                      agency.actif && agency.id !== commercial?.agenceId,
                  )
                  .map((agency) => (
                    <option key={agency.id} value={agency.id}>
                      {agency.nom} ({agency.code})
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary"
            onClick={close}
            disabled={saving}
          >
            Annuler
          </button>
          <button
            type="submit"
            className="primary small"
            disabled={
              loading ||
              saving ||
              !targetAgencyId ||
              !commercial?.agenceId
            }
          >
            {saving ? "Transfert…" : "Confirmer le transfert"}
          </button>
        </div>
      </form>
    </div>
  )
}
