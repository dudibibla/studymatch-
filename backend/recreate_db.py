from app.init_db import init_db

if __name__ == "__main__":
    init_db(drop_first=True)
    print("✅ DB recreated (drop_all + create_all).")
