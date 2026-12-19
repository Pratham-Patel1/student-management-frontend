
import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

// ========================================
// API CONFIGURATION
// ========================================

const API_URL = "https://student-management-backend-49m8.onrender.com/students";

const emptyForm = {
  id: "",
  name: "",
  course: "",
};


// ========================================
// ERROR HANDLING
// ========================================

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;

  // FastAPI validation errors can be arrays
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;
        return item.msg || JSON.stringify(item);
      })
      .join(", ");
  }

  if (typeof detail === "string") {
    return detail;
  }

  if (detail && typeof detail === "object") {
    return JSON.stringify(detail);
  }

  return error.message || "An unexpected error occurred.";
}


// ========================================
// AXIOS ERROR HANDLING
// ========================================

axios.defaults.timeout = 15000;


// ========================================
// MAIN APPLICATION
// ========================================

function App() {

  const [students, setStudents] = useState([]);

  const [form, setForm] = useState(emptyForm);

  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");


  // ======================================
  // GET: FETCH STUDENTS WHEN PAGE LOADS
  // ======================================

  useEffect(() => {
    let active = true;

    async function loadStudents() {

      try {

        console.log("Fetching students...");

        const response = await axios.get(API_URL);

        if (active) {

          console.log("Fetched Students:", response.data);

          if (!Array.isArray(response.data)) {
            throw new Error("Invalid student data received from server.");
          }

          setStudents(response.data);

          setError("");
        }

      } catch (requestError) {

        if (active) {

          console.error("Fetch Error:", requestError);

          setError(getErrorMessage(requestError));

        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadStudents();

    return () => {
      active = false;
    };

  }, []);


  // ======================================
  // REFRESH STUDENT LIST
  // ======================================

  async function fetchStudents() {

    try {

      const response = await axios.get(API_URL);

      if (!Array.isArray(response.data)) {
        throw new Error("Invalid student data received.");
      }

      setStudents(response.data);

      setError("");

      return true;

    } catch (requestError) {

      console.error("Fetch Error:", requestError);

      setError(getErrorMessage(requestError));

      return false;

    }

  }


  // ======================================
  // TRACK USER INPUT
  // ======================================

  function handleChange(event) {

    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));

  }


  // ======================================
  // RESET FORM
  // ======================================

  function resetForm() {

    setForm(emptyForm);

    setEditingId(null);

  }


  // ======================================
  // POST: ADD STUDENT
  // PUT: UPDATE STUDENT
  // ======================================

  async function handleSubmit(event) {

    event.preventDefault();

    setSaving(true);

    setError("");

    const name = form.name.trim();

    const course = form.course.trim();

    if (!name || !course) {

      setError("Name and course are required.");

      setSaving(false);

      return;
    }

    // Prepare student information
    const student = {
      name,
      course,
    };


    // Validate optional ID for new student
    if (editingId === null && form.id.trim() !== "") {

      const manualId = Number(form.id);

      if (!Number.isSafeInteger(manualId) || manualId < 1) {

        setError("Please enter a valid positive student ID.");

        setSaving(false);

        return;
      }

      student.id = manualId;

    }


    console.log("Submitting Student:", student);

    try {

      let response;

      if (editingId === null) {

        // =================================
        // ADD NEW STUDENT
        // =================================

        response = await axios.post(
          API_URL,
          student
        );

        console.log("Created Student:", response.data);

      } else {

        // =================================
        // UPDATE EXISTING STUDENT
        // =================================

        response = await axios.put(
          `${API_URL}/${editingId}`,
          {
            name,
            course,
          }
        );

        console.log("Updated Student:", response.data);

      }


      // Reset form after successful operation
      resetForm();


      // Refresh records
      await fetchStudents();


      // Success message
      alert(
        editingId === null
          ? "Student added successfully!"
          : "Student updated successfully!"
      );

    } catch (requestError) {

      console.error("Submit Error:", requestError);

      setError(getErrorMessage(requestError));

    } finally {

      setSaving(false);

    }

  }


  // ======================================
  // EDIT STUDENT
  // ======================================

  function startEditing(student) {

    setForm({
      id: String(student.id),
      name: student.name,
      course: student.course,
    });

    setEditingId(student.id);

    setError("");

    console.log("Editing Student:", student);

  }


  // ======================================
  // CANCEL EDITING
  // ======================================

  function cancelEditing() {

    resetForm();

    setError("");

  }


  // ======================================
  // DELETE STUDENT
  // ======================================

  async function deleteStudent(id) {

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this student?"
    );

    if (!confirmDelete) {
      return;
    }

    setError("");

    try {

      const response = await axios.delete(
        `${API_URL}/${id}`
      );

      console.log("Deleted Student:", id);

      console.log("Server Response:", response.data);


      // Update student list without reloading page
      setStudents((currentStudents) =>
        currentStudents.filter(
          (student) => student.id !== id
        )
      );


      // Cancel editing if deleted student was selected
      if (editingId === id) {
        cancelEditing();
      }


      alert("Student deleted successfully!");

    } catch (requestError) {

      console.error("Delete Error:", requestError);

      setError(getErrorMessage(requestError));

    }

  }


  // ======================================
  // USER INTERFACE
  // ORIGINAL UI PRESERVED
  // ======================================

  return (

    <main className="container">

      <h1>Student Management</h1>

     <p className="intro">
  Your centralized workspace for managing student information.
</p>


      {/* STUDENT FORM */}

      <form
        className="student-form"
        onSubmit={handleSubmit}
      >

        <input
          type="number"
          name="id"
          min="1"
          placeholder="ID (optional)"
          aria-label="Student ID"
          value={form.id}
          onChange={handleChange}
        />

        <input
          type="text"
          name="name"
          placeholder="Name"
          aria-label="Student name"
          value={form.name}
          onChange={handleChange}
          required
        />

        <input
          type="text"
          name="course"
          placeholder="Course"
          aria-label="Course"
          value={form.course}
          onChange={handleChange}
          required
        />

        <button
          type="submit"
          disabled={saving}
        >
          {saving
            ? "Saving..."
            : editingId === null
              ? "Add Student"
              : "Update Student"}
        </button>


        {editingId !== null && (

          <button
            type="button"
            className="cancel-btn"
            onClick={cancelEditing}
          >
            Cancel
          </button>

        )}

      </form>


      {/* ERROR MESSAGE */}

      {error && (

        <p className="error-message" role="alert">
          {error}
        </p>

      )}


      {/* STUDENT TABLE */}

      <table>

        <thead>

          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Course</th>
            <th>Actions</th>
          </tr>

        </thead>


        <tbody>

          {loading ? (

            <tr>
              <td colSpan="4">
                Loading students...
              </td>
            </tr>

          ) : students.length === 0 ? (

            <tr>
              <td colSpan="4">
                No students found.
              </td>
            </tr>

          ) : (

            students.map((student) => (

              <tr key={student.id}>

                <td>{student.id}</td>

                <td>{student.name}</td>

                <td>{student.course}</td>

                <td>

                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() => startEditing(student)}
                    disabled={saving}
                  >
                    Edit
                  </button>

                  {" "}

                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => deleteStudent(student.id)}
                    disabled={saving}
                  >
                    Delete
                  </button>

                </td>

              </tr>

            ))

          )}

        </tbody>

      </table>

    </main>

  );

}

export default App;
