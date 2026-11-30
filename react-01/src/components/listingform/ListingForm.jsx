import "./ListingForm.css";
import { useState } from "react";
import { API_URL } from "../../api";
import { validateListing, conditions, categories } from "../../validation/listing";
import FormField from "../formfield/FormField";
import PhotoUpload from "../photoupload/PhotoUpload";

const emptyListing = {
    name: "",
    brand: "",
    price: "",
    size: "",
    condition: "",
    category: "",
    description: "",
};

// listing values from a product (for the edit form)
const valuesFrom = (product) => ({
    name: product.name,
    brand: product.brand,
    price: String(product.priceValue),
    size: product.size,
    condition: product.condition,
    category: product.category,
    description: product.description || "",
});

// PART 13: form that POSTs a new listing (with its photo) to the server.
// onAdded gets the product the server sends back, so the page's list can update right away.
// PART 14: with a product passed in, the same form edits that listing with a PUT request instead,
// and onSaved gets the updated product. In edit mode the photo is optional (same as the server).
const ListingForm = ({ product, onAdded, onSaved, onCancel }) => {
    const editing = Boolean(product);
    // ids start with "edit" in the modal so they never clash with the Sell page form's "item" ids
    const prefix = editing ? "edit" : "item";

    const [values, setValues] = useState(editing ? valuesFrom(product) : emptyListing);
    const [photo, setPhoto] = useState(null);
    // fields the user has left at least once, so errors don't show while they're still typing the first time
    const [touched, setTouched] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [sending, setSending] = useState(false);
    // tells the user whether the listing was added: { type: "success" | "error", message }
    const [status, setStatus] = useState(null);

    const errors = validateListing(values, photo, !editing);
    const showError = (field) => ((touched[field] || submitted) && errors[field]) || "";

    const handleChange = (e) => {
        setValues({ ...values, [e.target.name]: e.target.value });
    };

    const handleBlur = (e) => {
        setTouched({ ...touched, [e.target.name]: true });
    };

    const handlePhoto = (file) => {
        setPhoto(file);
        setTouched({ ...touched, photo: true });
    };

    // aria props that connect an input to its error message for screen readers
    const errorProps = (field) => ({
        "aria-invalid": Boolean(showError(field)),
        "aria-describedby": showError(field) ? `${prefix}-${field}-error` : undefined,
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        setStatus(null);

        // stop here if the browser-side check finds a problem, and jump to the first one
        const problems = Object.keys(errors);
        if (problems.length) {
            const first = document.getElementById(`${prefix}-${problems[0]}`);
            if (first) first.focus();
            setStatus({ type: "error", message: `Fix the ${problems.length === 1 ? "highlighted field" : `${problems.length} highlighted fields`} and try again.` });
            return;
        }

        // multer on the server reads the photo from form data under the name "img"
        const formData = new FormData();
        Object.entries(values).forEach(([key, value]) => formData.append(key, value.trim()));
        // when editing, only send a photo if a new one was picked
        if (photo) formData.append("img", photo);

        setSending(true);

        try {
            const response = await fetch(editing ? `${API_URL}/api/products/${product.id}` : `${API_URL}/api/products`, {
                method: editing ? "PUT" : "POST",
                body: formData,
            });

            if (!response.ok) {
                // Joi / multer message from the server, e.g. "Price must be between $1 and $5,000"
                const message = await response.text();
                setStatus({ type: "error", message: message || "The server couldn't save your listing. Try again." });
            } else if (editing) {
                // 200 from the PUT: hand the updated product back (the modal shows the success message)
                const updated = await response.json();
                setSending(false);
                onSaved(updated);
                return;
            } else {
                const added = await response.json();
                onAdded(added);
                setStatus({ type: "success", message: `${added.name} is listed! It's now at the top of Latest Listings.` });

                // clear the form for the next item
                setValues(emptyListing);
                setPhoto(null);
                setTouched({});
                setSubmitted(false);
            }
        } catch (err) {
            console.log(err);
            setStatus({ type: "error", message: "Couldn't reach the server. Check your connection and try again." });
        }

        setSending(false);
    };

    const descriptionLength = values.description.trim().length;

    return (
        <form className={editing ? "listing-form listing-form--edit" : "listing-form"} onSubmit={handleSubmit} noValidate>
            <div className="form-head">
                <h2 className="form-title">{editing ? "Edit Listing" : "Draft Your Listing"}</h2>
                <p className="form-desc">{editing ? "Update anything below. Your current photo stays unless you replace it." : "Your gear goes live in the shop as soon as you list it."}</p>
            </div>

            {status && (
                <div className={`form-status form-status--${status.type}`} role={status.type === "error" ? "alert" : "status"}>
                    <span className="status-icon" aria-hidden="true">
                        {status.type === "success" ? "✓" : "!"}
                    </span>
                    <p className="status-message">{status.message}</p>
                    {status.type === "success" && (
                        <a className="status-link" href="#latest-listings">
                            See it
                        </a>
                    )}
                </div>
            )}

            <PhotoUpload id={`${prefix}-photo`} photo={photo} onChange={handlePhoto} error={showError("photo")} currentImg={editing ? product.img : ""} />

            <FormField id={`${prefix}-name`} label="Item Title" error={showError("name")}>
                <input
                    className="form-input"
                    id={`${prefix}-name`}
                    name="name"
                    type="text"
                    placeholder="e.g., Patagonia Tres 3-in-1 Parka"
                    value={values.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    {...errorProps("name")}
                />
            </FormField>

            <div className="form-row">
                <FormField id={`${prefix}-brand`} label="Brand" error={showError("brand")}>
                    <input
                        className="form-input"
                        id={`${prefix}-brand`}
                        name="brand"
                        type="text"
                        placeholder="e.g., Patagonia"
                        value={values.brand}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        {...errorProps("brand")}
                    />
                </FormField>

                <FormField id={`${prefix}-price`} label="Price (USD)" error={showError("price")}>
                    <div className="price-input-wrap">
                        <span className="price-symbol">$</span>
                        <input
                            className="form-input"
                            id={`${prefix}-price`}
                            name="price"
                            type="number"
                            min="1"
                            max="5000"
                            step="0.01"
                            placeholder="65.00"
                            value={values.price}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            {...errorProps("price")}
                        />
                    </div>
                </FormField>
            </div>

            <div className="form-row form-row--3">
                <FormField id={`${prefix}-category`} label="Category" error={showError("category")}>
                    <select className="form-select" id={`${prefix}-category`} name="category" value={values.category} onChange={handleChange} onBlur={handleBlur} {...errorProps("category")}>
                        <option value="">Choose one</option>
                        {categories.map((category) => (
                            <option key={category.value} value={category.value}>
                                {category.label}
                            </option>
                        ))}
                    </select>
                </FormField>

                <FormField id={`${prefix}-condition`} label="Condition" error={showError("condition")}>
                    <select className="form-select" id={`${prefix}-condition`} name="condition" value={values.condition} onChange={handleChange} onBlur={handleBlur} {...errorProps("condition")}>
                        <option value="">Choose one</option>
                        {conditions.map((condition) => (
                            <option key={condition} value={condition}>
                                {condition}
                            </option>
                        ))}
                    </select>
                </FormField>

                <FormField id={`${prefix}-size`} label="Size" error={showError("size")}>
                    <input
                        className="form-input"
                        id={`${prefix}-size`}
                        name="size"
                        type="text"
                        placeholder="e.g., Size M, 65L"
                        value={values.size}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        {...errorProps("size")}
                    />
                </FormField>
            </div>

            <FormField id={`${prefix}-description`} label="Description (optional)" error={showError("description")} hint={`${descriptionLength}/500 characters`}>
                <textarea
                    className="form-textarea"
                    id={`${prefix}-description`}
                    name="description"
                    placeholder="Mention fit, materials, any flaws, and what's included..."
                    value={values.description}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    {...errorProps("description")}
                ></textarea>
            </FormField>

            {editing ? (
                <div className="form-actions">
                    <button className="form-cancel" type="button" onClick={onCancel} disabled={sending}>
                        Cancel
                    </button>
                    <button className="form-submit" type="submit" disabled={sending}>
                        {sending ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            ) : (
                <button className="form-submit" type="submit" disabled={sending}>
                    {sending ? "Listing your gear..." : "List Item"}
                </button>
            )}
        </form>
    );
};

export default ListingForm;
