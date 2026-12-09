let members = [];


// Show notification
function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.style.display = "block";

    setTimeout(() => {
        toast.style.display = "none";
    }, 2500);
}


// Load members from database
async function loadMembers() {
    try {
        const response = await fetch("/api/members");

        if (!response.ok) {
            throw new Error("Failed to load members");
        }

        const data = await response.json();

        members = data.members;

        document.getElementById("totalCount").textContent = data.total;
        document.getElementById("availableCount").textContent = data.available;
        document.getElementById("unavailableCount").textContent = data.unavailable;

        renderMembers();

    } catch (error) {
        showToast("Unable to connect to server");
        console.error(error);
    }
}


// Display team members
function renderMembers() {
    const table = document.getElementById("memberTable");
    const search = document.getElementById("searchInput")
        .value.toLowerCase();

    const filter = document.getElementById("statusFilter").value;

    const filteredMembers = members.filter(member => {

        const matchesSearch =
            member.name.toLowerCase().includes(search) ||
            member.email.toLowerCase().includes(search) ||
            member.role.toLowerCase().includes(search);

        const matchesStatus =
            filter === "all" ||
            (filter === "available" && member.available === 1) ||
            (filter === "unavailable" && member.available === 0);

        return matchesSearch && matchesStatus;
    });

    table.innerHTML = "";

    document.getElementById("emptyMessage").hidden =
        filteredMembers.length !== 0;

    filteredMembers.forEach(member => {

        const isAvailable = member.available === 1;

        const date = member.updated_at
            ? new Date(member.updated_at.replace(" ", "T")).toLocaleString()
            : "Not updated";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <div class="member-info">
                    <div class="member-avatar">
                        ${escapeHTML(member.name.charAt(0).toUpperCase())}
                    </div>
                    <div>
                        <strong>${escapeHTML(member.name)}</strong>
                        <div class="member-email">
                            ${escapeHTML(member.email)}
                        </div>
                    </div>
                </div>
            </td>

            <td>${escapeHTML(member.role)}</td>

            <td>
                <span class="status ${isAvailable ? 'available' : 'unavailable'}">
                    ${isAvailable ? 'Available' : 'Unavailable'}
                </span>
            </td>

            <td>${escapeHTML(date)}</td>

            <td>
                <label class="switch">
                    <input type="checkbox"
                        ${isAvailable ? 'checked' : ''}
                        onchange="updateAvailability(${member.id}, this.checked)">
                    <span class="slider"></span>
                </label>

                <button class="delete-btn"
                    onclick="deleteMember(${member.id})">
                    Delete
                </button>
            </td>
        `;

        table.appendChild(row);
    });
}


// Escape HTML to safely display member data
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// Update availability
async function updateAvailability(id, available) {
    try {
        const response = await fetch(`/api/members/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                available: available
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Update failed");
        }

        showToast("Availability updated successfully!");

        await loadMembers();

    } catch (error) {
        showToast(error.message);
        loadMembers();
    }
}


// Open add member popup
function openModal() {
    document.getElementById("memberModal").style.display = "flex";
}


// Close popup
function closeModal() {
    document.getElementById("memberModal").style.display = "none";
}


// Add new member
document.getElementById("memberForm").addEventListener("submit",
    async function(event) {

        event.preventDefault();

        const name = document.getElementById("memberName").value.trim();
        const email = document.getElementById("memberEmail").value.trim();
        const role = document.getElementById("memberRole").value.trim();

        try {
            const response = await fetch("/api/members", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: name,
                    email: email,
                    role: role
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to add member");
            }

            closeModal();
            this.reset();

            showToast("New team member added!");

            await loadMembers();

        } catch (error) {
            showToast(error.message);
        }
    });


// Delete member
async function deleteMember(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this team member?"
    );

    if (!confirmDelete) return;

    try {
        const response = await fetch(`/api/members/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Delete failed");
        }

        showToast("Team member deleted successfully!");

        await loadMembers();

    } catch (error) {
        showToast(error.message);
    }
}


// Close modal when clicking outside
document.getElementById("memberModal").addEventListener("click",
    function(event) {
        if (event.target === this) {
            closeModal();
        }
    });


// Initial dashboard loading
loadMembers();