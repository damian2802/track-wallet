import FuelLogTable from "../components/FuelLogTable";
import MaintenanceLogTable from "../components/MaintenanceLogTable";
import VehicleForm from "../components/VehicleForm";
import VehicleList from "../components/VehicleList";
import { useFuelLogs } from "../hooks/useFuelLogs";
import { useMaintenanceLogs } from "../hooks/useMaintenanceLogs";
import { useFuelStats } from "../hooks/useFuelStats";
import { useVehicleEditor } from "../hooks/useVehicleEditor";
import { useVehicleList } from "../hooks/useVehicleList";
import { ALL_CARS } from "../utils/vehicleView";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import Modal from "../../../shared/components/Modal";
import MonthFilter from "../../../shared/components/MonthFilter";
import Spinner from "../../../shared/components/Spinner";
import StatCards from "../../../shared/components/StatCards";
import { useInfiniteScroll } from "../../../shared/hooks/useInfiniteScroll";
import "../styles/VehiclesLayout.css";

export default function VehiclesLayout() {
  const list = useVehicleList();
  const editor = useVehicleEditor(list.placeVehicle, list.removeVehicle);
  const stats = useFuelStats(list.selected, list.selectedVehicle);
  const fills = useFuelLogs(list.selectedVehicleId);
  const { scrollRef, sentinelRef } = useInfiniteScroll(fills.loadMore, fills.canLoadMore);
  const services = useMaintenanceLogs(list.selectedVehicleId);
  const { scrollRef: servicesScrollRef, sentinelRef: servicesSentinelRef } = useInfiniteScroll(
    services.loadMore,
    services.canLoadMore
  );

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h4 className="mb-0">Vehicles</h4>
        <button className="btn btn-primary" onClick={editor.handleStartAdd}>
          Add car
        </button>
      </div>

      <ErrorAlert message={list.error} />

      {list.isLoading && <Spinner className="d-flex justify-content-center py-4" />}

      {list.isEmpty && (
        <div className="card">
          <div className="card-body text-muted">
            No cars yet. Add your car, then pick the <strong>Fuel</strong> category when you add a transaction
            to log a fill with its liters and km.
          </div>
        </div>
      )}

      {list.vehicles.length > 0 && (
        <div className="row g-4">
          <div className="col-lg-4">
            <VehicleList
              items={list.items}
              showAllCars={list.showAllCars}
              isAllCarsSelected={list.isAllCarsSelected}
              onSelect={list.setSelected}
              onSelectAll={() => list.setSelected(ALL_CARS)}
              onEdit={editor.handleStartEdit}
            />
          </div>

          <div className="col-lg-8">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <h5 className="mb-0">{list.title}</h5>
              <MonthFilter
                monthLabel={stats.monthLabel}
                toggleLabel={stats.toggleLabel}
                canGoToPrevious={stats.canGoToPreviousMonth}
                canGoToNext={stats.canGoToNextMonth}
                disabled={stats.isLoading}
                onPrevious={stats.handlePreviousMonth}
                onNext={stats.handleNextMonth}
                onToggle={stats.handleToggleAllTime}
              />
            </div>

            <ErrorAlert message={stats.error} />
            {stats.isLoading && !stats.hasData && <Spinner className="d-flex justify-content-center py-4" />}
            <StatCards items={stats.items} />

            {list.selectedVehicleId && (
              <>
                <h6 className="mt-4 mb-2">Fills</h6>
                <ErrorAlert message={fills.error} />
                <div ref={scrollRef} className="vehicles-layout__fills border rounded overflow-y-auto">
                  {fills.isEmpty ? (
                    <p className="text-muted p-3 mb-0">
                      No fills yet. Add a transaction in the Fuel category to log one.
                    </p>
                  ) : (
                    <FuelLogTable rows={fills.rows} />
                  )}
                  <div ref={sentinelRef} className="text-center py-2">
                    {fills.isLoading && <Spinner />}
                  </div>
                </div>

                <h6 className="mt-4 mb-2">Maintenance</h6>
                <ErrorAlert message={services.error} />
                <div ref={servicesScrollRef} className="vehicles-layout__fills border rounded overflow-y-auto">
                  {services.isEmpty ? (
                    <p className="text-muted p-3 mb-0">
                      No maintenance yet. Add a transaction in the Car Maintenance category and pick this car.
                    </p>
                  ) : (
                    <MaintenanceLogTable rows={services.rows} />
                  )}
                  <div ref={servicesSentinelRef} className="text-center py-2">
                    {services.isLoading && <Spinner />}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <Modal isOpen={editor.isOpen} title={editor.title} onClose={() => editor.setIsOpen(false)}>
        <VehicleForm
          values={editor.form}
          fuelTypeOptions={editor.fuelTypeOptions}
          submitLabel={editor.submitLabel}
          isEditing={editor.isEditing}
          archiveLabel={editor.archiveLabel}
          archiveHint={editor.archiveHint}
          canDelete={editor.canDelete}
          deleteHint={editor.deleteHint}
          isSaving={editor.isSaving}
          error={editor.error}
          onChange={editor.handleFormChange}
          onSubmit={editor.handleSaveVehicle}
          onToggleArchive={editor.handleToggleArchive}
          onDelete={editor.handleDeleteVehicle}
          onCancel={() => editor.setIsOpen(false)}
        />
      </Modal>
    </div>
  );
}
