import React, { useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import Email from "./Email";
import { render } from "@react-email/render";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";



const ContactForm = () => {

  const params = new URLSearchParams(window.location.search);
  //const params_id_from_name = params.get('id_from_name')
 
  const form = useRef();
  // for validation
  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Το όνομα σου είναι απαραίτητο."),
    petname: Yup.string().required(
      "Δεν πιστεύω να ξέχασες πως λένε το κατοικίδιο σου;"
    ),
    petage: Yup.string().required(
      "Ευαίσθητη ερώτηση, αλλά πρέπει να απαντήσεις!"
    ),
    pettype: Yup.string().required("Πρέπει να ξέρω!"),
    projectGoal: Yup.string().required("Χρειαζόμαστε μια διάγνωση."),
    vetname: Yup.string(),
    email: Yup.string()
      .required("Το email είναι απαραίτητο!")
      .email("Μη έγκυρη email διεύθυνση."),
    mobile: Yup.string().required("Πως θα επικοινωνήσω μαζί σου;"),
  });

  const formOptions = { resolver: yupResolver(validationSchema) };
  // get functions to build form with useForm() hook
  const { register, handleSubmit, formState } = useForm(formOptions);
  const { errors } = formState;

  const toastOptions = {
    position: "top-right",
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    progress: undefined,
  };

  async function onSubmit(data, e) {
    e.preventDefault();
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          petname: data.petname,
          petage: data.petage,
          pettype: data.pettype,
          email: data.email,
          projectGoal: data.projectGoal,
          vetname: data.vetname,
          mobile: data.mobile,
        }),
      });
      if (!res.ok) throw new Error(`Contact request failed: ${res.status}`);
      toast.success("Λάβαμε το μήνυμα σου και θα απαντήσουμε σύντομα!", {
        ...toastOptions,
        autoClose: 3000,
      });
      e.target.reset();
    } catch (err) {
      console.error(err);
      toast.error("Κάτι δεν πήγε καλά, προσπάθησε ξανά.", {
        ...toastOptions,
        autoClose: 5000,
      });
    }
  }

  return (
    <>
      <form ref={form} style={{ display: "none" }}>
        <input type="text" readOnly id="messageInput" name="message" />
      </form>
      <form onSubmit={handleSubmit(onSubmit)} className="contact_form">
        <div className="ptf-form-group">
          <label data-number="01">Πως σε λένε;</label>
          <input
            type="text"
            name="name"
            id="id_from_name"
            value={params.get('from_name')}
            {...register("name")}
            className={`${errors.name ? "is-invalid" : ""}`}
          />
          {errors.name && (
            <div className="invalid-feedback">{errors.name?.message}</div>
          )}
        </div>
        {/* End .ptf-form-group */}

        <div className="ptf-form-group">
          <label data-number="02">
            Ποιο είναι το όνομα του κατοικίδιου σου;
          </label>
          <input
            type="text"
            name="petname"
            id="id_petname"
            value={params.get('petname')}
            {...register("petname")}
            className={`${errors.petname ? "is-invalid" : ""}`}
          />
          {errors.petname && (
            <div className="invalid-feedback">{errors.petname?.message}</div>
          )}
        </div>
        {/* End .ptf-form-group */}

        <div className="ptf-form-group">
          <label data-number="03">Τι ηλικία έχει;</label>
          <input
            type="text"
            name="petage"
            id="id_petage"
            value={params.get('petage')}
            {...register("petage")}
            className={`${errors.petage ? "is-invalid" : ""}`}
          />
          {errors.petage && (
            <div className="invalid-feedback">{errors.petage?.message}</div>
          )}
        </div>
        {/* End .ptf-form-group */}

        <div className="ptf-form-group">
          <label data-number="04">Τι ζωάκι είναι;</label>
          <select
            name="pettype"
            id="id_pettype"
            {...register("pettype")}
            className={`${errors.pettype ? "is-invalid" : ""}`}
          >
            <option value="Σκύλος">Σκύλος</option>
            <option value="Γάτα">Γάτα</option>
            <option value="άλλο θηλαστικό">Άλλο</option>
          </select>
          {errors.pettype && (
            <div className="invalid-feedback">{errors.pettype?.message}</div>
          )}
        </div>
        {/* End .ptf-form-group */}

        <div className="ptf-form-group">
          <label data-number="05">Ποιο είναι το email σου;</label>
          <input
            name="email"
            id="id_email_id"
            type="text"
            value={params.get('email')}
            {...register("email")}
            className={` ${errors.email ? "is-invalid" : ""}`}
          />
          {errors.email && (
            <div className="invalid-feedback">{errors.email?.message}</div>
          )}
        </div>
        {/* End .ptf-form-group */}

        <div className="ptf-form-group">
          <label data-number="06">
            Περιέγραψε το πρόβλημα που αντιμετωπίζεις.
          </label>
          <textarea
            type="text"
            name="projectGoal"
            id="id_projectGoal"
            value={params.get('project')}
            {...register("projectGoal")}
            className={`${errors.projectGoal ? "is-invalid" : ""}`}
          />
          {errors.projectGoal && (
            <div className="invalid-feedback">
              {errors.projectGoal?.message}
            </div>
          )}
        </div>
        {/* End .ptf-form-group */}

        <div className="ptf-form-group">
          <label data-number="07">Πως λέγεται ο/η κτηνίατρος σου;</label>
          <input
            type="text"
            name="vetname"
            id="id_vetname"
            {...register("vetname")}
            className={`${errors.vetname ? "is-invalid" : ""}`}
          />
          {errors.vetname && (
            <div className="invalid-feedback">{errors.vetname?.message}</div>
          )}
        </div>
        {/* End .ptf-form-group */}

        <div className="ptf-form-group">
          <label data-number="08">Το κινητό σου τηλέφωνο;</label>
          <input
            type="text"
            name="mobile"
            id="id_mobile"
            value={params.get('mobile')}
            {...register("mobile")}
            className={`${errors.mobile ? "is-invalid" : ""}`}
          />
          {errors.mobile && (
            <div className="invalid-feedback">{errors.mobile?.message}</div>
          )}
        </div>
        {/* End .ptf-form-group */}

        {/* <!--Spacer--> */}
        <div className="ptf-spacer" style={{ "--ptf-xxl": "5.625rem" }}></div>

        <button
          className="ptf-submit-button"
          disabled={formState.isSubmitting}
        >
          Αποστολή
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            viewBox="0 0 17 17"
          >
            <path d="M16 .997V10h-1V2.703L4.683 13l-.707-.708L14.291 1.997H6.975v-1H16z" />
          </svg>
        </button>
        {/* End .ptf-submit-button */}
      </form>
    </>
  );
};

export default ContactForm;
