"""Admin password hash for config.json:  python tools/make_hash.py"""
import getpass
from werkzeug.security import generate_password_hash

pw = getpass.getpass("Admin password: ")
print(generate_password_hash(pw))
