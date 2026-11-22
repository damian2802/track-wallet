import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Vehicle } from "@project/shared-types/vehicles";
import { addVehicle, deleteVehicle, updateVehicle } from "../api/vehiclesApi";
import { emptyVehicleForm, fuelTypeOptions, toVehiclePayload, validateVehicleForm, valuesFromVehicle } from "../utils/vehicleForm";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// Add/edit dialog, with archive and delete for an existing car.
// `editing` is null when adding a new car.
export function useVehicleEditor(placeVehicle: (saved: Vehicle) => void, removeVehicle: (vehicleId: string) => void) {
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [form, setForm] = useState(emptyVehicleForm);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const handleStartAdd = () => {
    setEditing(null);
    setForm(emptyVehicleForm());
    setError("");
    setIsOpen(true);
  };

  const handleStartEdit = (vehicle: Vehicle) => {
    setEditing(vehicle);
    setForm(valuesFromVehicle(vehicle));
    setError("");
    setIsOpen(true);
  };

  const handleFormChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveVehicle = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationError = validateVehicleForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const payload = toVehiclePayload(form);
      const saved = editing ? await updateVehicle({ id: Number(editing.id), ...payload }) : await addVehicle(payload);
      placeVehicle(saved);
      setIsOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save car"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!editing) return;

    setIsSaving(true);
    setError("");
    try {
      placeVehicle(await updateVehicle({ id: Number(editing.id), archived: !editing.archived }));
      setIsOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update car"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteVehicle = async () => {
    if (!editing) return;

    setIsSaving(true);
    setError("");
    try {
      const deleted = await deleteVehicle(editing.id);
      removeVehicle(deleted.vehicle_id);
      setIsOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete car"));
    } finally {
      setIsSaving(false);
    }
  };

  const fills = editing?.fuel_log_count ?? 0;

  return {
    isOpen,
    setIsOpen,
    form,
    isSaving,
    error,
    title: editing ? "Edit car" : "Add car",
    submitLabel: editing ? "Save" : "Add",
    fuelTypeOptions,
    isEditing: editing !== null,
    archiveLabel: editing?.archived ? "Unarchive" : "Archive",
    archiveHint: editing?.archived
      ? "Archived cars are hidden from the fuel form."
      : "Archive a car you no longer use: it's hidden from the fuel form, its fills stay.",
    canDelete: editing !== null && fills === 0,
    deleteHint: fills > 0 ? `This car has ${fills} fill${fills === 1 ? "" : "s"}, so it can only be archived.` : "",
    handleStartAdd,
    handleStartEdit,
    handleFormChange,
    handleSaveVehicle,
    handleToggleArchive,
    handleDeleteVehicle,
  };
}
