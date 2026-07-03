import re
from django.core.exceptions import ValidationError
from django.utils.translation import gettext as _

class CustomMinimumLengthValidator:
    def __init__(self, min_length=8):
        self.min_length = min_length

    def validate(self, password, user=None):
        if len(password) < self.min_length:
            raise ValidationError(
                _("رمز عبور باید حداقل %(min_length)d کاراکتر باشد."),
                code='password_too_short',
                params={'min_length': self.min_length},
            )

    def get_help_text(self):
        return _("رمز عبور شما باید حداقل %d کاراکتر باشد.") % self.min_length


class CustomNumberValidator:
    def validate(self, password, user=None):
        if not re.search(r'\d', password):
            raise ValidationError(
                _("رمز عبور باید شامل حداقل یک عدد (0-9) باشد."),
                code='password_no_number',
            )

    def get_help_text(self):
        return _("رمز عبور باید شامل حداقل یک عدد باشد.")


class CustomSpecialCharValidator:
    def validate(self, password, user=None):
        if not re.search(r'[!@#$%^&*(),.?":{}|<>_\-+=]', password):
            raise ValidationError(
                _("رمز عبور باید شامل حداقل یک کاراکتر خاص (مثل @, #, $, ! و...) باشد."),
                code='password_no_special_char',
            )

    def get_help_text(self):
        return _("رمز عبور باید شامل حداقل یک کاراکتر خاص باشد.")


class CustomUppercaseLowercaseValidator:
    def validate(self, password, user=None):
        if not re.search(r'[a-z]', password) or not re.search(r'[A-Z]', password):
            raise ValidationError(
                _("رمز عبور باید همزمان شامل حروف کوچک و بزرگ انگلیسی باشد."),
                code='password_no_upper_lower',
            )

    def get_help_text(self):
        return _("رمز عبور باید شامل ترکیب حروف کوچک و بزرگ انگلیسی باشد.")


class CustomSimilarityValidator:
    def validate(self, password, user=None):
        if user and user.username:
            from django.contrib.auth.password_validation import UserAttributeSimilarityValidator
            validator = UserAttributeSimilarityValidator()
            try:
                validator.validate(password, user)
            except ValidationError:
                raise ValidationError(
                    _("رمز عبور نباید شباهت زیادی به نام کاربری شما داشته باشد."),
                    code='password_too_similar',
                )

    def get_help_text(self):
        return _("رمز عبور نباید شبیه نام کاربری شما باشد.")
