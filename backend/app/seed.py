"""Idempotent database seed script for FixLoop demo environment.

Demo accounts created (ONLY when database is empty / user missing):
- Admin:      Admin ID: ADM-001 | Email: admin@fixloop.in       | Password: Admin@123
- Customer:   Email: customer@fixloop.in                        | Password: Customer@123
- Customer 2: Email: priya.nair@example.com                     | Password: Customer@123
- Technician: Tech ID: TECH-101 | Email: arjun.tech@fixloop.in  | Password: Tech@123
- Technician: Tech ID: TECH-102 | Email: meera.tech@fixloop.in  | Password: Tech@123
- Technician: Tech ID: TECH-103 | Email: rohan.tech@fixloop.in  | Password: Tech@123
- Technician: Tech ID: TECH-104 | Email: kavya.tech@fixloop.in  | Password: Tech@123
- Technician: Tech ID: TECH-105 | Email: vikram.tech@fixloop.in | Password: Tech@123 (pending approval)
"""

import json
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.entities import (
    Booking,
    Complaint,
    CustomerProfile,
    Diagnosis,
    Notification,
    Payment,
    RepairRequest,
    RepairStatusHistory,
    Review,
    TechnicianLocation,
    TechnicianProfile,
    User,
)
from app.services.diagnosis_service import DIAGNOSIS_DISCLAIMER


def seed_database(db: Session) -> None:
    if db.query(User).filter(User.email == "admin@fixloop.in").first():
        return

    now = datetime.now(timezone.utc)

    # 1. Admin (never created via public registration)
    admin = User(
        email="admin@fixloop.in",
        password_hash=hash_password("Admin@123"),
        full_name="FixLoop Administrator",
        phone="+91 80 4123 0001",
        role="admin",
        admin_code="ADM-001",
        is_active=True,
    )
    db.add(admin)

    # 2. Customers
    customer1 = User(
        email="customer@fixloop.in",
        password_hash=hash_password("Customer@123"),
        full_name="Ananya Sharma",
        phone="+91 98450 11223",
        role="customer",
        is_active=True,
    )
    customer2 = User(
        email="priya.nair@example.com",
        password_hash=hash_password("Customer@123"),
        full_name="Priya Nair",
        phone="+91 98801 44556",
        role="customer",
        is_active=True,
    )
    db.add_all([customer1, customer2])
    db.flush()

    db.add_all(
        [
            CustomerProfile(
                user_id=customer1.id,
                default_address="42, 12th Main Road, Indiranagar, Bengaluru",
                city="Bengaluru",
                state="Karnataka",
                pincode="560038",
                latitude=12.9784,
                longitude=77.6408,
            ),
            CustomerProfile(
                user_id=customer2.id,
                default_address="18, 4th Cross, Koramangala 4th Block, Bengaluru",
                city="Bengaluru",
                state="Karnataka",
                pincode="560034",
                latitude=12.9352,
                longitude=77.6245,
            ),
        ]
    )

    # 3. Technicians (sample profiles with Bengaluru coordinates for nearby map demo)
    tech_specs = [
        {
            "email": "arjun.tech@fixloop.in",
            "name": "Arjun Menon",
            "phone": "+91 99001 20101",
            "code": "TECH-101",
            "specialization": "Laptop Repair",
            "exp": 7,
            "location": "100 Feet Road, Indiranagar, Bengaluru",
            "city": "Bengaluru",
            "bio": "Chip-level laptop motherboard, display assembly, and thermal servicing specialist.",
            "charge": 299.0,
            "verified": True,
            "status": "approved",
            "lat": 12.9719,
            "lng": 77.6412,
            "jobs": 14,
        },
        {
            "email": "meera.tech@fixloop.in",
            "name": "Meera Iyer",
            "phone": "+91 99001 20102",
            "code": "TECH-102",
            "specialization": "Mobile Repair",
            "exp": 5,
            "location": "80 Feet Road, Koramangala, Bengaluru",
            "city": "Bengaluru",
            "bio": "OLED/LCD display replacement, battery diagnostics, and USB-C charging port repair.",
            "charge": 199.0,
            "verified": True,
            "status": "approved",
            "lat": 12.9345,
            "lng": 77.6266,
            "jobs": 21,
        },
        {
            "email": "rohan.tech@fixloop.in",
            "name": "Rohan Kulkarni",
            "phone": "+91 99001 20103",
            "code": "TECH-103",
            "specialization": "Desktop Repair",
            "exp": 9,
            "location": "Church Street, MG Road, Bengaluru",
            "city": "Bengaluru",
            "bio": "Workstation PSU, GPU diagnostics, NVMe upgrades, and custom PC troubleshooting.",
            "charge": 349.0,
            "verified": True,
            "status": "approved",
            "lat": 12.9756,
            "lng": 77.6066,
            "jobs": 18,
        },
        {
            "email": "kavya.tech@fixloop.in",
            "name": "Kavya Reddy",
            "phone": "+91 99001 20104",
            "code": "TECH-104",
            "specialization": "Tablet Repair",
            "exp": 4,
            "location": "3rd Block, Jayanagar, Bengaluru",
            "city": "Bengaluru",
            "bio": "iPad and Android tablet digitizer replacement, battery swaps, and connector repair.",
            "charge": 249.0,
            "verified": True,
            "status": "approved",
            "lat": 12.9299,
            "lng": 77.5841,
            "jobs": 9,
        },
        {
            "email": "vikram.tech@fixloop.in",
            "name": "Vikram Joshi",
            "phone": "+91 99001 20105",
            "code": "TECH-105",
            "specialization": "Electronic Accessories",
            "exp": 3,
            "location": "Whitefield Main Road, Bengaluru",
            "city": "Bengaluru",
            "bio": "Headphones, chargers, smartwatches, and audio accessory repair technician (pending admin review).",
            "charge": 179.0,
            "verified": False,
            "status": "pending",
            "lat": 12.9698,
            "lng": 77.7499,
            "jobs": 0,
        },
    ]

    tech_profiles: list[TechnicianProfile] = []
    for spec in tech_specs:
        u = User(
            email=spec["email"],
            password_hash=hash_password("Tech@123"),
            full_name=spec["name"],
            phone=spec["phone"],
            role="technician",
            is_active=True,
        )
        db.add(u)
        db.flush()
        tp = TechnicianProfile(
            user_id=u.id,
            technician_code=spec["code"],
            specialization=spec["specialization"],
            experience_years=spec["exp"],
            service_location=spec["location"],
            city=spec["city"],
            bio=spec["bio"],
            base_service_charge=spec["charge"],
            is_available=True,
            is_verified=spec["verified"],
            approval_status=spec["status"],
            average_rating=None,
            total_reviews=0,
            completed_jobs=spec["jobs"],
        )
        db.add(tp)
        db.flush()
        db.add(
            TechnicianLocation(
                technician_id=tp.id,
                address=spec["location"],
                city=spec["city"],
                latitude=spec["lat"],
                longitude=spec["lng"],
                service_radius_km=18.0,
            )
        )
        tech_profiles.append(tp)

    # 4. Sample Repair Requests
    r1 = RepairRequest(
        repair_code="FXL-2026-1001A1",
        customer_id=customer1.id,
        assigned_technician_id=tech_profiles[0].id,
        device_category="Laptops",
        device_brand="Dell",
        device_model="Inspiron 15 5520",
        problem_description="Screen flickers intermittently when opening the lid and shows vertical lines.",
        purchase_year=2023,
        customer_location="42, 12th Main Road, Indiranagar, Bengaluru",
        latitude=12.9784,
        longitude=77.6408,
        status="repair_in_progress",
        estimated_cost_min=2500.00,
        estimated_cost_max=6500.00,
        final_cost=3200.00,
        service_charge=299.00,
        technician_notes="Inspecting eDP display flex cable before confirming panel swap.",
        created_at=now - timedelta(days=2),
    )
    r2 = RepairRequest(
        repair_code="FXL-2026-1002B2",
        customer_id=customer1.id,
        assigned_technician_id=tech_profiles[1].id,
        device_category="Smartphones",
        device_brand="Samsung",
        device_model="Galaxy S23",
        problem_description="Battery drains from 100% to 15% in under 4 hours with mild heating.",
        purchase_year=2024,
        customer_location="42, 12th Main Road, Indiranagar, Bengaluru",
        latitude=12.9784,
        longitude=77.6408,
        status="payment_completed",
        estimated_cost_min=900.00,
        estimated_cost_max=2800.00,
        final_cost=1950.00,
        service_charge=199.00,
        technician_notes="Replaced degraded lithium battery pack and tested charging current.",
        created_at=now - timedelta(days=9),
    )
    r3 = RepairRequest(
        repair_code="FXL-2026-1003C3",
        customer_id=customer1.id,
        assigned_technician_id=tech_profiles[3].id,
        device_category="Tablets",
        device_brand="Apple",
        device_model="iPad Air 5",
        problem_description="Touch screen unresponsive along the lower-left edge after minor drop.",
        purchase_year=2023,
        customer_location="42, 12th Main Road, Indiranagar, Bengaluru",
        latitude=12.9784,
        longitude=77.6408,
        status="repair_completed",
        estimated_cost_min=2200.00,
        estimated_cost_max=7000.00,
        final_cost=4100.00,
        service_charge=249.00,
        technician_notes="Digitizer assembly replaced and touch calibration verified.",
        created_at=now - timedelta(days=4),
    )
    r4 = RepairRequest(
        repair_code="FXL-2026-1004D4",
        customer_id=customer2.id,
        assigned_technician_id=None,
        device_category="Laptops",
        device_brand="Lenovo",
        device_model="ThinkPad E14",
        problem_description="Laptop fan runs loudly and device overheats during video calls.",
        purchase_year=2022,
        customer_location="18, 4th Cross, Koramangala 4th Block, Bengaluru",
        latitude=12.9352,
        longitude=77.6245,
        status="diagnosis_completed",
        estimated_cost_min=900.00,
        estimated_cost_max=2600.00,
        service_charge=249.00,
        created_at=now - timedelta(hours=10),
    )
    db.add_all([r1, r2, r3, r4])
    db.flush()

    # Diagnoses
    db.add_all(
        [
            Diagnosis(
                repair_request_id=r1.id,
                customer_id=customer1.id,
                device_category="Laptops",
                device_brand="Dell",
                device_model="Inspiron 15 5520",
                problem_description=r1.problem_description,
                detected_issue="Possible Display / Screen Assembly Problem",
                possible_categories=json.dumps(["Display Panel", "Display Flex Cable"]),
                explanation="Symptoms suggest a loose display flex cable or failing panel controller.",
                estimated_cost_min=2500.0,
                estimated_cost_max=6500.0,
                recommended_steps=json.dumps(["Back up important files.", "Schedule a display cable check before panel replacement."]),
                diagnosis_note=DIAGNOSIS_DISCLAIMER,
                confidence_score=None,
                analysis_mode="demo_heuristic",
                is_ml_model_connected=False,
            ),
            Diagnosis(
                repair_request_id=r4.id,
                customer_id=customer2.id,
                device_category="Laptops",
                device_brand="Lenovo",
                device_model="ThinkPad E14",
                problem_description=r4.problem_description,
                detected_issue="Possible Cooling / Thermal Management Fault",
                possible_categories=json.dumps(["Cooling Fan", "Thermal Paste / Heatsink"]),
                explanation="High fan noise and overheating point to clogged vents or aged thermal paste.",
                estimated_cost_min=900.0,
                estimated_cost_max=2600.0,
                recommended_steps=json.dumps(["Keep vents clear.", "Book internal cleaning and thermal repasting."]),
                diagnosis_note=DIAGNOSIS_DISCLAIMER,
                confidence_score=None,
                analysis_mode="demo_heuristic",
                is_ml_model_connected=False,
            ),
        ]
    )

    # Status history
    db.add_all(
        [
            RepairStatusHistory(repair_request_id=r1.id, status="request_received", note="Request submitted.", created_at=now - timedelta(days=2)),
            RepairStatusHistory(repair_request_id=r1.id, status="diagnosis_completed", note="Preliminary assessment completed.", created_at=now - timedelta(days=2) + timedelta(minutes=10)),
            RepairStatusHistory(repair_request_id=r1.id, status="technician_assigned", note="Assigned to Arjun Menon (TECH-101).", created_at=now - timedelta(days=1)),
            RepairStatusHistory(repair_request_id=r1.id, status="repair_in_progress", note="Device under bench inspection.", created_at=now - timedelta(hours=6)),
            RepairStatusHistory(repair_request_id=r2.id, status="request_received", note="Request submitted.", created_at=now - timedelta(days=9)),
            RepairStatusHistory(repair_request_id=r2.id, status="diagnosis_completed", note="Battery health issue flagged.", created_at=now - timedelta(days=9) + timedelta(minutes=5)),
            RepairStatusHistory(repair_request_id=r2.id, status="technician_assigned", note="Assigned to Meera Iyer (TECH-102).", created_at=now - timedelta(days=8)),
            RepairStatusHistory(repair_request_id=r2.id, status="repair_in_progress", note="Battery replacement in progress.", created_at=now - timedelta(days=7)),
            RepairStatusHistory(repair_request_id=r2.id, status="repair_completed", note="Battery replaced and verified.", created_at=now - timedelta(days=7) + timedelta(hours=3)),
            RepairStatusHistory(repair_request_id=r2.id, status="payment_completed", note="Invoice INV-FXL-2026-DEMO01 paid.", created_at=now - timedelta(days=7) + timedelta(hours=4)),
            RepairStatusHistory(repair_request_id=r3.id, status="request_received", note="Request submitted.", created_at=now - timedelta(days=4)),
            RepairStatusHistory(repair_request_id=r3.id, status="technician_assigned", note="Assigned to Kavya Reddy (TECH-104).", created_at=now - timedelta(days=3)),
            RepairStatusHistory(repair_request_id=r3.id, status="repair_completed", note="Digitizer replacement complete. Ready for payment.", created_at=now - timedelta(days=1)),
            RepairStatusHistory(repair_request_id=r4.id, status="request_received", note="Request submitted.", created_at=now - timedelta(hours=10)),
            RepairStatusHistory(repair_request_id=r4.id, status="diagnosis_completed", note="Cooling/thermal issue identified in demo mode.", created_at=now - timedelta(hours=10) + timedelta(minutes=4)),
        ]
    )

    # Bookings
    db.add_all(
        [
            Booking(
                repair_request_id=r1.id,
                customer_id=customer1.id,
                technician_id=tech_profiles[0].id,
                scheduled_date=date.today(),
                time_slot="11:00 AM - 01:00 PM",
                service_address=r1.customer_location,
                status="confirmed",
                notes="Please carry Dell eDP cable diagnostic tool.",
            ),
            Booking(
                repair_request_id=r2.id,
                customer_id=customer1.id,
                technician_id=tech_profiles[1].id,
                scheduled_date=date.today() - timedelta(days=7),
                time_slot="02:00 PM - 04:00 PM",
                service_address=r2.customer_location,
                status="completed",
            ),
        ]
    )

    # Completed Payment for r2
    db.add(
        Payment(
            invoice_number="INV-FXL-2026-DEMO01",
            repair_request_id=r2.id,
            customer_id=customer1.id,
            technician_id=tech_profiles[1].id,
            repair_amount=1950.00,
            service_charge=199.00,
            tax_amount=386.82,
            total_amount=2535.82,
            currency="INR",
            razorpay_order_id="order_demo_seed0001",
            razorpay_payment_id="pay_demo_seed0001",
            razorpay_signature="demo_seeded_record",
            payment_mode="demo_razorpay",
            status="paid",
            paid_at=now - timedelta(days=7) + timedelta(hours=4),
        )
    )

    # Real review tied to completed repair r2 (average_rating computed strictly from DB reviews)
    db.add(
        Review(
            repair_request_id=r2.id,
            customer_id=customer1.id,
            technician_id=tech_profiles[1].id,
            rating=5,
            comment="Prompt doorstep battery swap and clear explanation of the final bill.",
        )
    )
    db.flush()

    # Recompute technician average rating solely from real review rows
    for tp in tech_profiles:
        avg_val, cnt_val = (
            db.query(func.avg(Review.rating), func.count(Review.id))
            .filter(Review.technician_id == tp.id)
            .first()
        )
        tp.average_rating = round(float(avg_val), 2) if avg_val is not None else None
        tp.total_reviews = int(cnt_val or 0)

    # Sample complaint for Admin panel
    db.add(
        Complaint(
            user_id=customer2.id,
            repair_request_id=r4.id,
            subject="Requesting earliest slot for thermal servicing",
            description="Looking for a same-day technician visit in Koramangala due to office deadlines.",
            status="open",
        )
    )

    # Notifications
    db.add_all(
        [
            Notification(
                user_id=customer1.id,
                title="Repair In Progress",
                message="Arjun Menon has started bench diagnostics for your Dell Inspiron 15 (FXL-2026-1001A1).",
                category="repair_status",
                related_repair_id=r1.id,
                is_read=False,
            ),
            Notification(
                user_id=customer1.id,
                title="Repair Completed — Payment Pending",
                message="Your iPad Air 5 repair (FXL-2026-1003C3) is complete. Proceed to Payments to settle the invoice.",
                category="payment",
                related_repair_id=r3.id,
                is_read=False,
            ),
            Notification(
                user_id=tech_profiles[0].user_id,
                title="New Available Request Nearby",
                message="Lenovo ThinkPad E14 thermal issue (FXL-2026-1004D4) is awaiting technician acceptance.",
                category="booking",
                related_repair_id=r4.id,
                is_read=False,
            ),
        ]
    )

    db.commit()
