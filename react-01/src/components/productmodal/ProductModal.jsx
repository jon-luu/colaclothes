import "./ProductModal.css";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { API_URL } from "../../api";
import ListingForm from "../listingform/ListingForm";

const categoryLabels = { apparel: "Apparel", gear: "Gear & Equipment" };

// PART 13: clicking a product opens this details modal.
// Built on the browser's <dialog> element: Esc closes it, focus stays inside, and the page behind is blocked.
// PART 14: when onUpdated / onDeleted are passed in, the modal also lets you edit (PUT) or delete (DELETE) the listing.
const ProductModal = ({ product, onClose, onZoom, onUpdated, onDeleted }) => {
    const dialogRef = useRef(null);
    // "details" | "edit" | "delete"
    const [view, setView] = useState("details");
    // lets the user know an edit worked, or why a delete didn't: { type, message }
    const [notice, setNotice] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const canManage = Boolean(onUpdated && onDeleted);
    const productId = product ? product.id : null;

    // open / close the dialog when a product is picked or cleared
    useEffect(() => {
        const dialog = dialogRef.current;
        if (product && !dialog.open) dialog.showModal();
        if (!product && dialog.open) dialog.close();
    }, [product]);

    // start on the details view each time a different product opens
    useEffect(() => {
        setView("details");
        setNotice(null);
    }, [productId]);

    // clicking the dark area outside the box closes it
    const handleBackdropClick = (e) => {
        if (e.target === dialogRef.current) onClose();
    };

    const addToCart = () => {
        toast.success(`${product.name} added to your cart`);
        onClose();
    };

    // PUT succeeded (200) - update the list and go back to the details with a success message
    const handleSaved = (updated) => {
        onUpdated(updated);
        setView("details");
        setNotice({ type: "success", message: "Changes saved. The listing is updated in the shop." });
    };

    // DELETE request
    const handleDelete = async () => {
        setDeleting(true);
        setNotice(null);

        try {
            const response = await fetch(`${API_URL}/api/products/${product.id}`, { method: "DELETE" });

            if (response.status === 200) {
                const deleted = await response.json();
                setDeleting(false);
                onDeleted(deleted);
                return;
            }

            const message = await response.text();
            setNotice({ type: "error", message: message || "The listing couldn't be deleted. Try again." });
        } catch (err) {
            console.log(err);
            setNotice({ type: "error", message: "Couldn't reach the server. Check your connection and try again." });
        }

        setDeleting(false);
    };

    const renderNotice = () =>
        notice && (
            <p className={`modal-notice modal-notice--${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>
                {notice.message}
            </p>
        );

    let cardClass = "modal-card";
    if (view === "edit") cardClass += " modal-card--form";

    return (
        <dialog className="product-modal" ref={dialogRef} onClose={onClose} onClick={handleBackdropClick} aria-labelledby="product-modal-title">
            {product && (
                <div className={cardClass}>
                    <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                    </button>

                    {view === "edit" ? (
                        <ListingForm product={product} onSaved={handleSaved} onCancel={() => setView("details")} />
                    ) : (
                        <>
                            <button className="modal-photo" type="button" onClick={onZoom} aria-label={`Zoom in on the photo of ${product.name}`}>
                                <img src={product.img} alt={product.name} />
                                <span className="modal-zoom-tag" aria-hidden="true">
                                    <svg viewBox="0 0 24 24">
                                        <circle cx="11" cy="11" r="7" />
                                        <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
                                    </svg>
                                    Zoom
                                </span>
                            </button>

                            {view === "delete" ? (
                                <div className="modal-info modal-confirm">
                                    <span className="confirm-icon" aria-hidden="true">
                                        <svg viewBox="0 0 24 24">
                                            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                                        </svg>
                                    </span>
                                    <h2 className="modal-title" id="product-modal-title">
                                        Delete this listing?
                                    </h2>
                                    <p className="modal-desc">
                                        <strong>{product.name}</strong> will be removed from the shop for everyone. This can't be undone.
                                    </p>
                                    {renderNotice()}
                                    <div className="modal-actions">
                                        <button className="modal-btn-secondary" type="button" onClick={() => setView("details")} disabled={deleting}>
                                            Keep Listing
                                        </button>
                                        <button className="modal-btn-danger" type="button" onClick={handleDelete} disabled={deleting}>
                                            {deleting ? "Deleting..." : "Delete Listing"}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="modal-info">
                                    {renderNotice()}

                                    <p className="modal-eyebrow">{categoryLabels[product.category] || "Listing"}</p>
                                    <h2 className="modal-title" id="product-modal-title">
                                        {product.name}
                                    </h2>
                                    <p className="modal-brand">{product.brand}</p>

                                    <p className="modal-price">{product.price}</p>

                                    {product.description && <p className="modal-desc">{product.description}</p>}

                                    <dl className="modal-details">
                                        <div className="modal-detail">
                                            <dt>Size</dt>
                                            <dd>{product.size}</dd>
                                        </div>
                                        <div className="modal-detail">
                                            <dt>Condition</dt>
                                            <dd>{product.condition}</dd>
                                        </div>
                                        <div className="modal-detail">
                                            <dt>Category</dt>
                                            <dd>{categoryLabels[product.category] || product.category}</dd>
                                        </div>
                                        <div className="modal-detail">
                                            <dt>Listing</dt>
                                            <dd>#{product.id}</dd>
                                        </div>
                                    </dl>

                                    <div className="modal-actions">
                                        <button className="modal-btn-primary" type="button" onClick={addToCart}>
                                            Add to Cart
                                        </button>
                                        <Link className="modal-btn-secondary" to="/contact" onClick={onClose}>
                                            Ask a Question
                                        </Link>
                                    </div>

                                    {canManage && (
                                        <div className="modal-manage">
                                            <span className="manage-label">Manage listing</span>
                                            <div className="manage-buttons">
                                                <button className="manage-btn" type="button" onClick={() => setView("edit")}>
                                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                                        <path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />
                                                    </svg>
                                                    Edit
                                                </button>
                                                <button
                                                    className="manage-btn manage-btn--danger"
                                                    type="button"
                                                    onClick={() => {
                                                        setNotice(null);
                                                        setView("delete");
                                                    }}
                                                >
                                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                                        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                                                    </svg>
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </dialog>
    );
};

export default ProductModal;
