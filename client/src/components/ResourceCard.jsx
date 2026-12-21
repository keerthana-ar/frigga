// Card showing one resource with Edit and Delete actions
function ResourceCard({ resource, onEdit, onDelete, isDeleting }) {
  return (
    <article className="card">
      <div className="card-header">
        <h3 className="card-title">{resource.name}</h3>
        <span className="badge badge-type">{resource.type}</span>
      </div>

      <dl className="card-details">
        <div>
          <dt>Capacity</dt>
          <dd>{resource.capacity}</dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>{resource.location}</dd>
        </div>
      </dl>

      <div className="card-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onEdit(resource)}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onDelete(resource)}
          disabled={isDeleting}
        >
          {isDeleting ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </article>
  );
}

export default ResourceCard;
