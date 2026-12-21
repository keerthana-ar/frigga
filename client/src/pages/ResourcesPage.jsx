import { useEffect, useState } from 'react';
import {
  createResource,
  deleteResource,
  getErrorMessage,
  getResources,
  updateResource,
} from '../services/api.js';
import ResourceCard from '../components/ResourceCard.jsx';
import ResourceForm from '../components/ResourceForm.jsx';

// Page 1: List resources as cards and allow add, edit, and delete
function ResourcesPage() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [editingResource, setEditingResource] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  async function loadResources() {
    setLoading(true);
    setLoadError('');
    try {
      const data = await getResources();
      setResources(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadResources();
  }, []);

  async function handleFormSubmit(payload) {
    setSaving(true);
    setFormError('');
    setActionError('');
    setSuccessMessage('');

    try {
      if (editingResource) {
        const updated = await updateResource(editingResource._id, payload);
        setResources((prev) =>
          prev.map((item) => (item._id === editingResource._id ? updated : item))
        );
        setEditingResource(null);
        setSuccessMessage('Resource updated.');
      } else {
        const created = await createResource(payload);
        setResources((prev) => [...prev, created]);
        setSuccessMessage('Resource added.');
      }
      return true;
    } catch (err) {
      setFormError(getErrorMessage(err));
      return false;
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(resource) {
    setEditingResource(resource);
    setFormError('');
    setActionError('');
    setSuccessMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleCancelEdit() {
    setEditingResource(null);
    setFormError('');
  }

  async function handleDelete(resource) {
    const confirmed = window.confirm(`Delete "${resource.name}"?`);
    if (!confirmed) return;

    setDeletingId(resource._id);
    setActionError('');
    setSuccessMessage('');

    try {
      await deleteResource(resource._id);
      setResources((prev) => prev.filter((item) => item._id !== resource._id));
      if (editingResource && editingResource._id === resource._id) {
        setEditingResource(null);
      }
      setSuccessMessage('Resource deleted.');
    } catch (err) {
      // Show the server's message (for example, if the resource has active bookings)
      setActionError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Resources</h1>
          <p className="subtitle">Manage campus labs, halls, and rooms.</p>
        </div>
      </div>

      <ResourceForm
        initialValues={editingResource}
        onSubmit={handleFormSubmit}
        onCancel={handleCancelEdit}
        isSubmitting={saving}
        serverError={formError}
      />

      {successMessage && (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      )}

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      {loading ? (
        <p className="status-text">Loading resources...</p>
      ) : loadError ? (
        <div className="alert alert-error" role="alert">
          <span>Failed to load resources: {loadError}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={loadResources}>
            Retry
          </button>
        </div>
      ) : resources.length === 0 ? (
        <p className="empty-state">No resources found. Add your first resource above.</p>
      ) : (
        <div className="card-grid">
          {resources.map((resource) => (
            <ResourceCard
              key={resource._id}
              resource={resource}
              onEdit={handleEdit}
              onDelete={handleDelete}
              isDeleting={deletingId === resource._id}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default ResourcesPage;
