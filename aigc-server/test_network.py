import httpx

print("Testing network connection to RunningHub...")
try:
    client = httpx.Client(timeout=10)
    response = client.get("https://www.runninghub.cn")
    print(f"Success! Status: {response.status_code}")
except Exception as e:
    print(f"Error: {e}")