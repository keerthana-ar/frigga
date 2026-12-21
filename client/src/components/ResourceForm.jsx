import { useEffect, useState } from 'react';

// Resource types allowed by server/models/Resource.model.js
const RESOURCE_TYPES = ['lab', 'hall', 'room'];

const EMPTY_FORM = {
  name: '',
  type: 'room',
  capacity: '',
  location: '',
};

// Reusable form for adding a new resource or editing an existing one
function ResourceForm({ initialValues, onSubmit, onCancel, isSubmitting, serverError }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [validationError, setValidationError] = useState('');

  // Populate form when switching between add mode and edit mode
  useEffect(() => {
    if (initialValues) {
      setForm({
        name: initialValues.name || '',
        type: initialValues.type || 'room',
        capacity: String(initialValues.capacity ?? ''),
        location: initialValues.location || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setValidationError('');
  }, [initialValues]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setValidationError('');

    const trimmedName = form.name.trim();
    const trimmedLocation = form.location.trim();
    const capacityNum = Number(form.capacity);

    if (!trimmedName || !form.type || !form.capacity || !trimmedLocation) {
      setValidationError('All fields are required.');
      return;
    }

    if (!Number.isInteger(capacityNum) || capacityNum < 1) {
      setValidationError('Capacity must be a whole number of at least 1.');
      return;
    }

    const ok = await onSubmit({
      name: trimmedName,
      type: form.type,
      capacity: capacityNum,
      location: trimmedLocation,
    });

    // Clear the form after successfully adding a new resource
    if (ok && !initialValues) {
      setForm(EMPTY_FORM);
    }
  }

  const isEditing = Boolean(initialValues);
  const errorToShow = validationError || serverError;

  return (
    <form className="panel form" onSubmit={handleSubmit} noValidate>
      <div className="panel-header">
        <h2>{isEditing ? `Edit Resource: ${initialValues.name}` : 'Add Resource'}</h2>
      </div>

      {errorToShow && (
        <div className="alert alert-error" role="alert">
          {errorToShow}
        </div>
      )}

      <div className="form-grid">
        <label className="field">
          <span>Name</span>
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. CS Lab 1"
            required
          />
        </label>

        <label className="field">
          <span>Type</span>
          <select name="type" value={form.type} onChange={handleChange} required>
            {RESOURCE_TYPES.map((type) => (
              <option key={type} value={type}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Capacity</span>
          <input
            type="number"
            name="capacity"
            min="1"
            step="1"
            value={form.capacity}
            onChange={handleChange}
            placeholder="e.g. 40"
            required
          />
        </label>

        <label className="field">
          <span>Location</span>
          <input
            type="text"
            name="location"
            value={form.location}
            onChange={handleChange}
            placeholder="e.g. Block A, Floor 2"
            required
          />
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting
            ? 'Saving...'
            : isEditing
              ? 'Save Changes'
              : 'Add Resource'}
        </button>
        {isEditing && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default ResourceForm;
