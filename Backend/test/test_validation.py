from app.validation import (
    get_password_errors,
    validate_product,
    validate_user_profile,
)


def valid_user(**overrides):
    user = {
        "firstName": "Ana",
        "lastName": "Prueba",
        "documentType": "CC",
        "documentNumber": "123456789",
        "address": "Calle 10",
        "phone": "3001234567",
        "email": "ana@example.com",
    }
    return {**user, **overrides}


def valid_product(**overrides):
    product = {
        "name": "Audífonos",
        "sku": "AUD-001",
        "price": "49.99",
        "stock": 10,
    }
    return {**product, **overrides}


def test_user_names_allow_twenty_characters_but_reject_longer_names():
    errors, _ = validate_user_profile(
        valid_user(firstName="A" * 20, lastName="B" * 21)
    )

    assert "firstName" not in errors
    assert "lastName" in errors


def test_password_allows_fifteen_characters_and_rejects_longer_passwords():
    assert not get_password_errors("ValidPass123456")
    assert "No debe superar 15 caracteres." in get_password_errors(
        "ValidPass1234567"
    )


def test_user_address_allows_sixty_characters_but_rejects_longer_addresses():
    valid_errors, _ = validate_user_profile(valid_user(address="C" * 60))
    invalid_errors, _ = validate_user_profile(valid_user(address="C" * 61))

    assert "address" not in valid_errors
    assert "address" in invalid_errors


def test_user_email_allows_forty_characters_but_rejects_longer_emails():
    valid_errors, _ = validate_user_profile(
        valid_user(email=f'{"a" * 35}@b.co')
    )
    invalid_errors, _ = validate_user_profile(
        valid_user(email=f'{"a" * 36}@b.co')
    )

    assert "email" not in valid_errors
    assert "email" in invalid_errors


def test_product_rejects_zero_price_and_names_over_limit():
    errors, _ = validate_product(
        valid_product(name="P" * 21, price="0")
    )

    assert "name" in errors
    assert "price" in errors


def test_product_accepts_requested_limits_and_rejects_values_over_them():
    valid_errors, _ = validate_product(
        valid_product(
            name="P" * 20,
            sku="S" * 20,
            category="C" * 20,
            description="D" * 255,
            price="1000000000",
        )
    )
    invalid_errors, _ = validate_product(
        valid_product(
            name="P" * 21,
            sku="S" * 21,
            category="C" * 21,
            description="D" * 256,
            price="1000000000.01",
        )
    )

    assert not valid_errors
    assert {"name", "sku", "category", "description", "price"} <= set(
        invalid_errors
    )
