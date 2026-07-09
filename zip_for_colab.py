import os
import zipfile

def zip_project(path, zip_name):
    print(f"Zipping project to {zip_name} (excluding .venv and .git)...")
    with zipfile.ZipFile(zip_name, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(path):
            # Exclude heavy or unnecessary directories
            if '.venv' in dirs:
                dirs.remove('.venv')
            if '.git' in dirs:
                dirs.remove('.git')
            if '__pycache__' in dirs:
                dirs.remove('__pycache__')
            
            for file in files:
                if file == zip_name or file.endswith(".zip"): 
                    continue
                file_path = os.path.join(root, file)
                arcname = os.path.relpath(file_path, path)
                zipf.write(file_path, arcname)
    print(f"✅ Created {zip_name} successfully! Size: {os.path.getsize(zip_name) / (1024*1024):.2f} MB")

if __name__ == "__main__":
    zip_project(".", "colab_upload.zip")
