/* =========================================================
   JELAJAHNUSA — SCRIPT UTAMA
   Berisi: scroll-spy navbar, modal booking, validasi form,
   panel detail destinasi, dan animasi scroll reveal.
========================================================= */

// ELEMEN GLOBAL: dipakai di beberapa fitur
const contactForm = document.querySelector("#contact-form");
const navbar = document.querySelector(".navbar");
const bookingModal = document.querySelector("#bookingModal");
const bookingForm = document.querySelector("#booking-form");
const contactDestination = document.querySelector("#contact-subject");
const bookingLaunchButton = document.querySelector("#contact-booking-launch");
const bookingLaunchError = document.querySelector("#booking-launch-error");
// MAPPING: menghubungkan region paket dengan nama destinasi
const destinationsByRegion = {
  Bali: "Bali",
  "Jawa Timur": "Bromo",
  "Papua Barat Daya": "Raja Ampat",
  "Nusa Tenggara Timur": "Labuan Bajo",
};
let activeBookingPackage = null;
let openBookingModal;

// FUNCTION: Mengambil data paket dari atribut data-* tombol booking.
// Mengembalikan null jika data tidak valid.
const getBookingPackage = (button) => {
  const destination = destinationsByRegion[button.dataset.region];
  const price = Number(button.dataset.price.replace(/\D/g, ""));

  if (!destination || !Number.isFinite(price) || price <= 0) {
    return null;
  }

  return {
    destination,
    region: button.dataset.region,
    title: button.dataset.title,
    duration: button.dataset.duration,
    price,
    image: button.dataset.image,
    description: button.dataset.description,
  };
};

// FITUR NAVBAR: scroll-spy (menandai menu aktif) + efek navbar saat scroll
if (navbar) {
  // Kumpulkan link menu yang mengarah ke section (href diawali "#")
  const navLinks = Array.from(
    navbar.querySelectorAll('.nav-link[href^="#"]'),
  );
  const sectionLinks = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      const section = id ? document.querySelector(id) : null;
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  // FUNCTION: Menandai satu link sebagai aktif dan merapikan aria-current
  const setActiveNav = (activeLink) => {
    navLinks.forEach((link) => {
      const isActive = link === activeLink;
      link.classList.toggle("active", isActive);
      if (isActive) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  };

  // FUNCTION: Dijalankan saat scroll/resize.
  // - Menambah class .is-scrolled ketika halaman mulai discroll.
  // - Menentukan section yang sedang terlihat untuk menu aktif.
  const updateNavbar = () => {
    navbar.classList.toggle("is-scrolled", window.scrollY > 0);
    if (!sectionLinks.length) return;
    const offset = navbar.offsetHeight + 120;
    let current = sectionLinks[0];
    sectionLinks.forEach((item) => {
      const top = item.section.getBoundingClientRect().top;
      if (top - offset <= 0) current = item;
    });
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 2) {
      current = sectionLinks[sectionLinks.length - 1];
    }
    if (current) setActiveNav(current.link);
  };

  // EVENT: klik menu langsung menandai link aktif
  navLinks.forEach((link) => {
    link.addEventListener("click", () => setActiveNav(link));
  });

  // EVENT: scroll & resize memicu update scroll-spy
  updateNavbar();
  window.addEventListener("scroll", updateNavbar, { passive: true });
  window.addEventListener("resize", updateNavbar);
}

// FITUR BOOKING MODAL: alur data -> review -> pembayaran -> sukses
if (bookingModal && bookingForm) {
  // Elemen input form booking
  const bookingDate = document.querySelector("#booking-date");
  const participants = document.querySelector("#booking-participants");
  const bookingName = document.querySelector("#booking-name");
  const bookingEmail = document.querySelector("#booking-email");
  const whatsapp = document.querySelector("#booking-whatsapp");
  // Elemen tampilan data paket di panel kiri & ringkasan
  const packageImage = document.querySelector("#booking-package-image");
  const summaryImage = document.querySelector("#booking-summary-image");
  const summaryTitle = document.querySelector("#booking-summary-title");
  const summaryDetails = document.querySelector("#booking-summary-details");
  const totalElement = document.querySelector("#booking-total");
  const review = document.querySelector("#booking-review");
  const reviewDetails = document.querySelector("#booking-review-details");
  const formErrors = document.querySelector("#booking-form-errors");
  const formErrorsList = document.querySelector("#booking-form-errors-list");
  // Layar tahap lanjutan dan tombol aksinya
  const paymentScreen = document.querySelector("#booking-payment");
  const paymentTotal = document.querySelector("#booking-payment-total");
  const paymentDetail = document.querySelector("#booking-payment-detail");
  const paymentMethodInputs = Array.from(
    bookingModal.querySelectorAll('input[name="payment-method"]'),
  );
  const successScreen = document.querySelector("#booking-success");
  const sendRequestButton = document.querySelector("#booking-send-request");
  const paymentBackButton = document.querySelector("#booking-payment-back");
  const payNowButton = document.querySelector("#booking-pay-now");
  const editButton = document.querySelector("#booking-edit");
  // Paket tambahan dan item stepper
  const addonOptions = Array.from(
    bookingForm.querySelectorAll("[data-addon-price]"),
  );
  const stepItems = Array.from(
    bookingModal.querySelectorAll("[data-booking-step]"),
  );
  // FUNCTION: Format angka jadi Rupiah (contoh: Rp 2.450.000)
  const formatPrice = (amount) =>
    `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
  // FUNCTION: Format tanggal ke bahasa Indonesia (contoh: Sen, 1 Januari 2026)
  const formatDate = (date) =>
    new Intl.DateTimeFormat("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(`${date}T00:00:00`));

  // DATA DUMMY: detail rekening/akun untuk tiap metode pembayaran
  const paymentDetails = {
    "Transfer Bank": [
      { label: "BCA", value: "1234567890", note: "a.n. PT Jelajah Nusa" },
      { label: "BNI", value: "0987654321", note: "a.n. PT Jelajah Nusa" },
    ],
    "E-Wallet": [
      { label: "GoPay", value: "0812-3456-7890", note: "a.n. JelajahNusa" },
      { label: "OVO", value: "0812-3456-7891", note: "a.n. JelajahNusa" },
    ],
    "Kartu Debit/Kredit": [
      {
        label: "Nomor kartu",
        value: "4111 1111 1111 1111",
        note: "Contoh kartu Visa (dummy)",
      },
      { label: "Masa berlaku", value: "12/29", note: "CVV 123" },
    ],
  };

  // FUNCTION: Tampilkan detail metode pembayaran yang sedang dipilih
  const renderPaymentDetail = () => {
    if (!paymentDetail) {
      return;
    }
    const selectedMethod = bookingModal.querySelector(
      'input[name="payment-method"]:checked',
    );
    const items = selectedMethod
      ? paymentDetails[selectedMethod.value]
      : null;
    if (!items) {
      paymentDetail.innerHTML = "";
      return;
    }
    paymentDetail.innerHTML = `
      <p class="booking-payment-detail-title">${selectedMethod.value} (dummy)</p>
      <ul>
        ${items
          .map(
            (item) => `
              <li>
                <span>${item.label}</span>
                <strong>${item.value}</strong>
                <small>${item.note}</small>
              </li>`,
          )
          .join("")}
      </ul>
    `;
  };

  // Atur tanggal minimum input = hari ini (tidak boleh mundur)
  const localToday = new Date();
  localToday.setMinutes(
    localToday.getMinutes() - localToday.getTimezoneOffset(),
  );
  bookingDate.min = localToday.toISOString().slice(0, 10);

  // FUNCTION: Menandai langkah stepper (current/complete) sesuai tahap
  const setBookingStep = (currentStep) => {
    stepItems.forEach((step) => {
      const stepNumber = Number(step.dataset.bookingStep);
      step.classList.toggle("is-current", stepNumber === currentStep);
      step.classList.toggle("is-complete", stepNumber < currentStep);
      if (stepNumber === currentStep) {
        step.setAttribute("aria-current", "step");
      } else {
        step.removeAttribute("aria-current");
      }
    });
  };

  // FUNCTION: Menghitung total = harga paket x peserta + paket tambahan
  const getBookingTotal = () => {
    const addonTotal = addonOptions.reduce(
      (total, addon) =>
        addon.checked ? total + Number(addon.dataset.addonPrice) : total,
      0,
    );
    return (
      activeBookingPackage.price * Number(participants.value) + addonTotal
    );
  };

  // FUNCTION: Menyembunyikan error dan membersihkan tanda invalid
  const clearBookingErrors = () => {
    if (!formErrors || !formErrorsList) return;
    formErrors.hidden = true;
    formErrors.classList.remove("is-visible");
    formErrorsList.innerHTML = "";
    bookingForm.querySelectorAll(".booking-field.is-invalid").forEach((el) => {
      el.classList.remove("is-invalid");
    });
    bookingForm.querySelectorAll("[aria-invalid='true']").forEach((el) => {
      el.removeAttribute("aria-invalid");
    });
  };

  // FUNCTION: Menampilkan daftar error di panel kiri (bawah harga)
  const showBookingErrors = (errors) => {
    if (!formErrors || !formErrorsList) return;
    formErrorsList.innerHTML = "";
    errors.forEach(({ field, message }) => {
      const li = document.createElement("li");
      li.textContent = message;
      formErrorsList.appendChild(li);
      const wrap = field ? field.closest(".booking-field") : null;
      if (wrap) wrap.classList.add("is-invalid");
      if (field) field.setAttribute("aria-invalid", "true");
    });
    formErrors.hidden = false;
    formErrors.classList.remove("is-visible");
    requestAnimationFrame(() => formErrors.classList.add("is-visible"));
  };

  // FUNCTION: Memeriksa semua input booking; mengembalikan array error
  const validateBookingForm = () => {
    const errors = [];
    const name = bookingName.value.trim();
    const email = bookingEmail.value.trim();
    const waDigits = whatsapp.value.replace(/\D/g, "");
    if (!bookingDate.value) {
      errors.push({ field: bookingDate, message: "Tanggal keberangkatan belum dipilih." });
    } else if (bookingDate.value < bookingDate.min) {
      errors.push({ field: bookingDate, message: "Tanggal keberangkatan tidak boleh sebelum hari ini." });
    }
    if (!participants.value) {
      errors.push({ field: participants, message: "Jumlah peserta belum dipilih." });
    }
    if (!name) {
      errors.push({ field: bookingName, message: "Nama lengkap belum diisi." });
    }
    if (!email) {
      errors.push({ field: bookingEmail, message: "Email belum diisi." });
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push({ field: bookingEmail, message: "Format email tidak valid (contoh: nama@email.com)." });
    }
    if (!whatsapp.value.trim()) {
      errors.push({ field: whatsapp, message: "Nomor WhatsApp belum diisi." });
    } else if (!(waDigits.length >= 10 && waDigits.length <= 15 && /^(08|628)\d{8,13}$/.test(waDigits))) {
      errors.push({ field: whatsapp, message: "Nomor WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx." });
    }
    return errors;
  };

  // FUNCTION: Memperbarui panel paket, ringkasan, dan total secara real-time
  const updateBookingSummary = () => {
    if (!activeBookingPackage) {
      return;
    }

    const dateText = bookingDate.value
      ? formatDate(bookingDate.value)
      : "Pilih tanggal";
    const participantText = `${participants.value} orang`;
    const total = getBookingTotal();
    const addons = addonOptions
      .filter((addon) => addon.checked)
      .map((addon) => addon.value);

    totalElement.textContent = formatPrice(total);
    summaryTitle.textContent = activeBookingPackage.title;
    summaryDetails.textContent = `${dateText} · ${participantText}`;
    packageImage.src = activeBookingPackage.image;
    packageImage.alt = `${activeBookingPackage.destination} - ${activeBookingPackage.title}`;
    summaryImage.src = activeBookingPackage.image;
    summaryImage.alt = "";
    document.querySelector("#booking-package-location").textContent =
      activeBookingPackage.destination === activeBookingPackage.region
        ? activeBookingPackage.destination
        : `${activeBookingPackage.destination}, ${activeBookingPackage.region}`;
    document.querySelector("#booking-package-title").textContent =
      activeBookingPackage.title;
    document.querySelector("#booking-package-duration").textContent =
      activeBookingPackage.duration;
    document.querySelector("#booking-package-description").textContent =
      activeBookingPackage.description;
    document.querySelector("#booking-package-price").textContent =
      `${formatPrice(activeBookingPackage.price)} / pax`;

    if (!review.hidden) {
      const rows = [
        ["Nama", bookingName.value.trim()],
        ["Email", bookingEmail.value.trim()],
        ["Destinasi", activeBookingPackage.destination],
        ["Paket", activeBookingPackage.title],
        ["Keberangkatan", dateText],
        ["Peserta", participantText],
        ["Paket tambahan", addons.length ? addons.join(", ") : "Tidak ada"],
        ["Nomor WhatsApp", whatsapp.value],
        ["Estimasi total", formatPrice(total)],
      ];
      reviewDetails.replaceChildren(
        ...rows.map(([label, value]) => {
          const row = document.createElement("p");
          const rowLabel = document.createElement("span");
          const rowValue = document.createElement("strong");
          rowLabel.textContent = label;
          rowValue.textContent = value;
          row.append(rowLabel, rowValue);
          return row;
        }),
      );

    }
  };

  // FUNCTION: Membuka modal booking dengan data paket terpilih
  openBookingModal = (bookingPackage) => {
    if (!bookingPackage) {
      bookingLaunchError.textContent =
        "Paket untuk destinasi ini belum tersedia.";
      bookingLaunchError.hidden = false;
      return;
    }

    activeBookingPackage = bookingPackage;
    bookingForm.reset();
    bookingModal.querySelector(
      'input[name="payment-method"][value="Transfer Bank"]',
    ).checked = true;
    bookingForm.hidden = false;
    review.hidden = true;
    paymentScreen.hidden = true;
    successScreen.hidden = true;
    setBookingStep(1);
    bookingLaunchError.hidden = true;
    updateBookingSummary();
    bootstrap.Modal.getOrCreateInstance(bookingModal).show();
  };

  // EVENT: klik "Booking Paket" -> siapkan data lalu buka modal
  document.querySelectorAll(".package-booking-button").forEach((button) => {
    button.addEventListener("click", () => {
      const bookingPackage = getBookingPackage(button);
      if (bookingPackage) {
        contactDestination.value = bookingPackage.destination;
        contactDestination.dispatchEvent(
          new Event("change", { bubbles: true }),
        );
      }
      openBookingModal(bookingPackage);
    });
  });

  // EVENT: setiap input berubah -> update ringkasan & hapus tanda error
  bookingForm.addEventListener("input", (e) => {
    updateBookingSummary();
    const wrap = e.target.closest(".booking-field");
    if (wrap && wrap.classList.contains("is-invalid")) {
      wrap.classList.remove("is-invalid");
      e.target.removeAttribute("aria-invalid");
      if (formErrors && !bookingForm.querySelector(".booking-field.is-invalid")) {
        formErrors.hidden = true;
        formErrors.classList.remove("is-visible");
      }
    }
  });
  // EVENT: perubahan select/checkbox -> hitung ulang total
  bookingForm.addEventListener("change", updateBookingSummary);

  // EVENT: submit form -> validasi, tampilkan error, atau lanjut ke review
  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearBookingErrors();
    const errors = validateBookingForm();
    if (errors.length) {
      showBookingErrors(errors);
      errors[0].field.focus({ preventScroll: true });
      return;
    }

    bookingForm.hidden = true;
    review.hidden = false;
    setBookingStep(2);
    updateBookingSummary();
  });

  // EVENT: tombol "Ubah Data" -> kembali ke form
  editButton.addEventListener("click", () => {
    review.hidden = true;
    bookingForm.hidden = false;
    setBookingStep(1);
    updateBookingSummary();
  });

  // EVENT: kirim permintaan (simulasi) -> tampilkan pembayaran
  sendRequestButton.addEventListener("click", () => {
    review.hidden = true;
    paymentScreen.hidden = false;
    paymentTotal.textContent = totalElement.textContent;
    renderPaymentDetail();
    setBookingStep(3);
  });

  // EVENT: ganti metode pembayaran -> perbarui detail rekening/akun
  paymentMethodInputs.forEach((input) => {
    input.addEventListener("change", renderPaymentDetail);
  });

  // EVENT: kembali dari pembayaran ke review
  paymentBackButton.addEventListener("click", () => {
    paymentScreen.hidden = true;
    review.hidden = false;
    setBookingStep(2);
  });

  // EVENT: bayar sekarang (dummy) -> tampilkan layar sukses
  payNowButton.addEventListener("click", () => {
    const selectedMethod = bookingModal.querySelector(
      'input[name="payment-method"]:checked',
    );
    if (!selectedMethod) {
      return;
    }

    paymentScreen.hidden = true;
    successScreen.hidden = false;
    document.querySelector("#booking-success-method").textContent =
      selectedMethod.value;
    document.querySelector("#booking-success-name").textContent =
      bookingName.value.trim();
    setBookingStep(4);
  });

  // EVENT Bootstrap: saat modal mulai tampil -> kunci scroll body
  bookingModal.addEventListener("show.bs.modal", () => {
    document.body.classList.add("booking-modal-open");
  });

  // EVENT Bootstrap: modal selesai tampil -> fokus ke input tanggal
  bookingModal.addEventListener("shown.bs.modal", () => {
    bookingDate.focus({ preventScroll: true });
  });

  // EVENT Bootstrap: modal tertutup -> reset form & kembali ke tahap 1
  bookingModal.addEventListener("hidden.bs.modal", () => {
    document.body.classList.remove("booking-modal-open");
    bookingForm.reset();
    clearBookingErrors();
    bookingForm.hidden = false;
    review.hidden = true;
    paymentScreen.hidden = true;
    successScreen.hidden = true;
    setBookingStep(1);
    activeBookingPackage = null;
  });

  // EVENT: tombol "Mulai Booking" di form kontak
  bookingLaunchButton.addEventListener("click", () => {
    if (!contactDestination.value) {
      contactDestination.classList.add("is-invalid");
      contactDestination.setAttribute("aria-invalid", "true");
      contactDestination.focus();
      return;
    }

    const packageButton = Array.from(
      document.querySelectorAll(".package-booking-button"),
    ).find(
      (button) =>
        destinationsByRegion[button.dataset.region] ===
        contactDestination.value,
    );
    openBookingModal(packageButton && getBookingPackage(packageButton));
  });
}

// FITUR FORM KONTAK: validasi sederhana + notifikasi sukses (tanpa reload)
if (contactForm) {
  // Ambil semua input dan elemen notifikasi sukses
  const fields = Array.from(
    contactForm.querySelectorAll("input, select, textarea"),
  );
  const successMessage = contactForm.querySelector(".contact-success");

  // EVENT: saat user mengetik/memilih, perbarui status valid field
  fields.forEach((field) => {
    const updateFieldState = () => {
      successMessage.classList.add("d-none");
      field.classList.remove("is-valid");

      if (field.value.trim() && field.checkValidity()) {
        field.classList.remove("is-invalid");
        field.removeAttribute("aria-invalid");
      }
    };

    field.addEventListener("input", updateFieldState);
    field.addEventListener("change", updateFieldState);
  });

  // EVENT: submit -> cek semua field; tampilkan sukses jika valid
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    successMessage.classList.add("d-none");

    let firstInvalidField;

    fields.forEach((field) => {
      const isValid = field.value.trim() !== "" && field.checkValidity();
      field.classList.toggle("is-invalid", !isValid);
      field.classList.toggle("is-valid", isValid);
      field.setAttribute("aria-invalid", String(!isValid));

      if (!isValid && !firstInvalidField) {
        firstInvalidField = field;
      }
    });

    if (firstInvalidField) {
      firstInvalidField.focus();
      return;
    }

    successMessage.classList.remove("d-none");
    contactForm.reset();
    fields.forEach((field) => {
      field.classList.remove("is-valid");
      field.removeAttribute("aria-invalid");
    });
  });
}

// FITUR DETAIL DESTINASI: panel expand dengan poster/video + data dinamis
const destinationDetail = document.querySelector("#destination-detail");

if (destinationDetail) {
  // Elemen media dan teks di dalam panel detail
  const detailVideo = destinationDetail.querySelector(
    "#destination-detail-video",
  );
  const detailPoster = destinationDetail.querySelector(
    "#destination-detail-poster",
  );
  const detailMedia = destinationDetail.querySelector(
    ".destination-detail-media",
  );
  const detailRegion = destinationDetail.querySelector(
    "#destination-detail-region",
  );
  const detailTitle = destinationDetail.querySelector(
    "#destination-detail-title",
  );
  const detailDescription = destinationDetail.querySelector(
    "#destination-detail-description",
  );
  const detailHighlights = destinationDetail.querySelector(
    "#destination-detail-highlights",
  );
  const detailPrice = destinationDetail.querySelector(
    "#destination-detail-price",
  );
  const detailDuration = destinationDetail.querySelector(
    "#destination-detail-duration",
  );
  const detailBook = destinationDetail.querySelector(
    "#destination-detail-book",
  );
  const closeTargets = destinationDetail.querySelectorAll(
    "[data-destination-close]",
  );
  let activeDestination = null;
  let lastFocused = null;

  // FUNCTION: Menghentikan & membersihkan video detail
  const stopDetailVideo = () => {
    if (detailMedia) detailMedia.classList.remove("video-ready");
    if (!detailVideo) return;
    detailVideo.pause();
    detailVideo.removeAttribute("src");
    detailVideo.load();
  };

  // FUNCTION: Menutup panel detail dan mengembalikan fokus tombol asal
  const closeDetail = () => {
    destinationDetail.classList.remove("is-open");
    destinationDetail.setAttribute("aria-hidden", "true");
    document
      .querySelectorAll("[data-destination-detail].is-active")
      .forEach((btn) => btn.classList.remove("is-active"));
    stopDetailVideo();
    activeDestination = null;
    if (lastFocused) {
      lastFocused.focus();
    }
  };

  // FUNCTION: Membuka/mengisi panel detail dari data-* tombol
  const openDetail = (button) => {
    document
      .querySelectorAll("[data-destination-detail].is-active")
      .forEach((btn) => btn.classList.remove("is-active"));
    button.classList.add("is-active");
    lastFocused = button;
    activeDestination = button.dataset;
    const image = button.dataset.image || "";
    const video = button.dataset.video || "";
    detailRegion.textContent = button.dataset.region;
    detailTitle.textContent = button.dataset.destination;
    detailDescription.textContent = button.dataset.description;
    detailPrice.textContent = button.dataset.price;
    detailDuration.textContent = button.dataset.duration;
    if (detailPoster) {
      detailPoster.src = image;
      detailPoster.alt = button.dataset.destination || "";
    }
    if (detailMedia) detailMedia.classList.remove("video-ready");
    if (detailVideo) {
      detailVideo.pause();
      detailVideo.setAttribute("aria-label", `Video destinasi ${button.dataset.destination || ""}`);
      // Saat video siap diputar, tampilkan video (sembunyikan poster)
      const revealVideo = () => {
        if (detailMedia) detailMedia.classList.add("video-ready");
      };
      detailVideo.onloadeddata = revealVideo;
      detailVideo.oncanplay = revealVideo;
      if (video) {
        if (detailVideo.getAttribute("src") !== video) {
          detailVideo.src = video;
          detailVideo.load();
        } else if (detailVideo.readyState >= 2) {
          revealVideo();
        }
        const playPromise = detailVideo.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
      } else {
        detailVideo.removeAttribute("src");
        detailVideo.load();
      }
    }
    detailHighlights.innerHTML = "";
    (button.dataset.highlights || "")
      .split("|")
      .filter((item) => item.trim() !== "")
      .forEach((item) => {
        const listItem = document.createElement("li");
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-check";
        icon.setAttribute("aria-hidden", "true");
        listItem.appendChild(icon);
        listItem.appendChild(document.createTextNode(item.trim()));
        detailHighlights.appendChild(listItem);
      });
    destinationDetail.classList.add("is-open");
    destinationDetail.setAttribute("aria-hidden", "false");
    const closeButton = destinationDetail.querySelector(
      ".destination-detail-close",
    );
    if (closeButton) {
      closeButton.focus();
    }
  };

  // EVENT: klik "Lihat Detail" -> buka panel sesuai kartu
  document.querySelectorAll("[data-destination-detail]").forEach((button) => {
    button.addEventListener("click", () => openDetail(button));
  });

  // EVENT: klik tombol tutup -> tutup panel
  closeTargets.forEach((target) => {
    target.addEventListener("click", closeDetail);
  });

  // EVENT: "Pesan Sekarang" -> buka modal booking paket yang sama
  detailBook.addEventListener("click", () => {
    const region = activeDestination ? activeDestination.region : "";
    const packageButton = region
      ? document.querySelector(
          `.package-booking-button[data-region="${region}"]`,
        )
      : null;
    closeDetail();
    if (packageButton) {
      packageButton.click();
    } else {
      const packagesSection = document.querySelector("#packages");
      if (packagesSection) {
        packagesSection.scrollIntoView({ behavior: "smooth" });
      }
    }
  });

  // EVENT: tombol Escape menutup panel detail
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      destinationDetail.classList.contains("is-open")
    ) {
      closeDetail();
    }
  });
}

// FITUR SCROLL REVEAL: setiap section muncul halus saat masuk viewport
const revealSections = Array.from(
  document.querySelectorAll("main > section"),
);

// Teknologi: IntersectionObserver (JS) + transisi CSS (.reveal / .is-visible)
if (revealSections.length && "IntersectionObserver" in window) {
  revealSections.forEach((section) => section.classList.add("reveal"));

  // Observer: tambahkan .is-visible sekali saat section mulai terlihat
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -5% 0px" },
  );

  // Mulai pantau semua section
  revealSections.forEach((section) => revealObserver.observe(section));
}

